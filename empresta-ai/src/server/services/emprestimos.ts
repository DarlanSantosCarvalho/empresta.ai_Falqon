import { prisma, type Tx } from "@/server/db";
import {
  ErroDominio,
  FILA_ATIVA,
  STATUS_ATIVOS,
  STATUS_COM_UNIDADE,
  STATUS_OPERACIONAIS,
  diaNoFuso,
  escolherUnidadeLivre,
  estaAtrasado,
  formatarDia,
  hoje as hojeNoFuso,
  podeEnviarLembrete,
  podeRetirar,
  podeTransicionar,
  resultadoChecklist,
  unidadeLivre,
  validarPedido,
  type Acao,
  type Periodo,
  type RespostaChecklist,
  type StatusEmprestimo,
} from "@/lib/domain";
import { avisarProximoDaFila } from "./fila";
import { notificar, registrarEvento } from "./registro";

export type RespostaItem = { itemId: string; conforme: boolean | null; observacao?: string | null };

/** Empréstimos ativos do equipamento que se sobrepõem ao período (R3). */
function emprestimosSobrepostos(tx: Tx, equipmentId: string, p: Periodo, statuses: readonly StatusEmprestimo[] = STATUS_ATIVOS) {
  return tx.loan.findMany({
    where: {
      equipmentId,
      status: { in: [...statuses] },
      dataInicio: { lte: p.fim },
      dataFim: { gte: p.inicio },
    },
    select: { id: true, unitId: true, dataInicio: true, dataFim: true, status: true },
  });
}

async function carregar(tx: Tx, loanId: string) {
  const loan = await tx.loan.findUnique({
    where: { id: loanId },
    include: { equipment: { select: { id: true, nome: true, category: { select: { checklistItems: { orderBy: { ordem: "asc" } } } } } }, unit: true, user: { select: { nome: true } } },
  });
  if (!loan) throw new ErroDominio("NAO_ENCONTRADO");
  return loan;
}

function exigirTransicao(status: Parameters<typeof podeTransicionar>[0], acao: Acao) {
  if (!podeTransicionar(status, acao)) throw new ErroDominio("TRANSICAO_INVALIDA");
}

/**
 * Atualiza o status só se ele ainda for o esperado. Protege contra duas
 * requisições simultâneas agindo sobre o mesmo empréstimo.
 */
async function trocarStatus(tx: Tx, loanId: string, de: StatusEmprestimo, data: Parameters<Tx["loan"]["update"]>[0]["data"]) {
  const r = await tx.loan.updateMany({ where: { id: loanId, status: de }, data });
  if (r.count !== 1) throw new ErroDominio("TRANSICAO_INVALIDA");
}

// ───────────────────────────── Colaborador ─────────────────────────────

export async function criarPedido(
  userId: string,
  dados: { equipmentId: string; inicio: Date; fim: Date; finalidade?: string | null },
  agora = new Date(),
) {
  return prisma.$transaction(async (tx) => {
    const equipamento = await tx.equipment.findUnique({ where: { id: dados.equipmentId } });
    if (!equipamento || !equipamento.ativo) throw new ErroDominio("EQUIPAMENTO_INATIVO");
    const periodo = { inicio: dados.inicio, fim: dados.fim };

    const [ativosDoUsuario, unidadesOperacionais, sobrepostos] = await Promise.all([
      tx.loan.count({ where: { userId, status: { in: [...STATUS_ATIVOS] } } }),
      tx.unit.count({ where: { equipmentId: equipamento.id, status: { in: [...STATUS_OPERACIONAIS] } } }),
      emprestimosSobrepostos(tx, equipamento.id, periodo),
    ]);

    const f = validarPedido({
      periodo,
      prazoMaximoDias: equipamento.prazoMaximoDias,
      hoje: hojeNoFuso(agora),
      ativosDoUsuario,
      unidadesOperacionais,
      emprestimosDoEquipamento: sobrepostos.map((e) => ({ inicio: e.dataInicio, fim: e.dataFim, status: e.status })),
    });
    if (f) throw ErroDominio.de(f);

    const loan = await tx.loan.create({
      data: {
        userId,
        equipmentId: equipamento.id,
        dataInicio: periodo.inicio,
        dataFim: periodo.fim,
        finalidade: dados.finalidade?.trim() || null,
        criadoEm: agora,
      },
      include: { user: { select: { nome: true } } },
    });
    await registrarEvento(tx, {
      tipo: "EMPRESTIMO_SOLICITADO",
      atorId: userId,
      loanId: loan.id,
      descricao: `${loan.user.nome} solicitou o empréstimo de ${formatarDia(periodo.inicio)} a ${formatarDia(periodo.fim)}`,
    });
    // Quem estava na fila e fez o pedido foi atendido (R9).
    await tx.waitlistEntry.updateMany({
      where: { userId, equipmentId: equipamento.id, status: { in: [...FILA_ATIVA] } },
      data: { status: "ATENDIDO" },
    });
    return loan;
  });
}

export async function cancelarPedido(userId: string, loanId: string) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    if (loan.userId !== userId) throw new ErroDominio("NAO_AUTORIZADO");
    exigirTransicao(loan.status, "CANCELAR");
    await trocarStatus(tx, loanId, loan.status, { status: "CANCELADO" });
    await registrarEvento(tx, {
      tipo: "EMPRESTIMO_CANCELADO",
      atorId: userId,
      loanId,
      unitId: loan.unitId ?? undefined,
      descricao: `${loan.user.nome} cancelou o pedido`,
    });
    await avisarProximoDaFila(tx, loan.equipmentId);
  });
}

// ─────────────────────────────── Gestor ────────────────────────────────

/** Unidades do equipamento com indicação de livre no período do empréstimo (R5). */
export async function unidadesParaAprovacao(loanId: string) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    const periodo = { inicio: loan.dataInicio, fim: loan.dataFim };
    const [unidades, reservas] = await Promise.all([
      tx.unit.findMany({ where: { equipmentId: loan.equipmentId, status: { not: "BAIXADA" } }, orderBy: { patrimonio: "asc" } }),
      emprestimosSobrepostos(tx, loan.equipmentId, periodo, STATUS_COM_UNIDADE),
    ]);
    const sugerida = escolherUnidadeLivre(unidades, reservas.map((r) => ({ ...r, inicio: r.dataInicio, fim: r.dataFim })), periodo);
    return {
      sugeridaId: sugerida?.id ?? null,
      unidades: unidades.map((u) => ({
        id: u.id,
        patrimonio: u.patrimonio,
        status: u.status,
        livre: unidadeLivre(u, reservas.map((r) => ({ ...r, inicio: r.dataInicio, fim: r.dataFim })), periodo),
      })),
    };
  });
}

/**
 * R5 — aprova escolhendo uma unidade operacional sem reserva sobreposta.
 * Leitura, checagem e gravação na mesma transação (o adapter SQLite
 * serializa transações), reconsultando as reservas da unidade.
 */
export async function aprovarPedido(gestorId: string, loanId: string, unitId?: string | null, agora = new Date()) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    exigirTransicao(loan.status, "APROVAR");
    const periodo = { inicio: loan.dataInicio, fim: loan.dataFim };

    const [unidades, reservas] = await Promise.all([
      tx.unit.findMany({ where: { equipmentId: loan.equipmentId }, orderBy: { patrimonio: "asc" } }),
      emprestimosSobrepostos(tx, loan.equipmentId, periodo, STATUS_COM_UNIDADE),
    ]);
    const reservasDominio = reservas.map((r) => ({ ...r, inicio: r.dataInicio, fim: r.dataFim }));

    let unidade;
    if (unitId) {
      unidade = unidades.find((u) => u.id === unitId);
      if (!unidade || !unidadeLivre(unidade, reservasDominio, periodo)) throw new ErroDominio("UNIDADE_INDISPONIVEL");
    } else {
      unidade = escolherUnidadeLivre(unidades, reservasDominio, periodo);
      if (!unidade) throw new ErroDominio("SEM_UNIDADE_LIVRE");
    }

    await trocarStatus(tx, loanId, "SOLICITADO", {
      status: "APROVADO",
      unitId: unidade.id,
      aprovadoPorId: gestorId,
      aprovadoEm: agora,
    });
    await registrarEvento(tx, {
      tipo: "EMPRESTIMO_APROVADO",
      atorId: gestorId,
      loanId,
      unitId: unidade.id,
      descricao: `Pedido de ${loan.user.nome} aprovado; unidade ${unidade.patrimonio} reservada de ${formatarDia(periodo.inicio)} a ${formatarDia(periodo.fim)}`,
    });
    await notificar(tx, {
      userId: loan.userId,
      tipo: "PEDIDO_APROVADO",
      titulo: "Pedido aprovado",
      mensagem: `Seu pedido de ${loan.equipment.nome} foi aprovado (${unidade.patrimonio}). Retire a partir de ${formatarDia(periodo.inicio)}.`,
      link: `/emprestimos/${loanId}`,
    });
    return { unitId: unidade.id, patrimonio: unidade.patrimonio };
  });
}

export async function recusarPedido(gestorId: string, loanId: string, motivo: string) {
  const texto = motivo.trim();
  if (texto.length < 3) throw new ErroDominio("MOTIVO_OBRIGATORIO");
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    exigirTransicao(loan.status, "RECUSAR");
    await trocarStatus(tx, loanId, "SOLICITADO", { status: "RECUSADO", motivoRecusa: texto });
    await registrarEvento(tx, { tipo: "EMPRESTIMO_RECUSADO", atorId: gestorId, loanId, descricao: `Pedido de ${loan.user.nome} recusado: ${texto}` });
    await notificar(tx, {
      userId: loan.userId,
      tipo: "PEDIDO_RECUSADO",
      titulo: "Pedido recusado",
      mensagem: `Seu pedido de ${loan.equipment.nome} foi recusado. Motivo: ${texto}`,
      link: `/emprestimos/${loanId}`,
    });
    await avisarProximoDaFila(tx, loan.equipmentId);
  });
}

/** Monta as respostas a partir dos itens atuais da categoria (snapshot do texto, R11). */
function montarRespostas(itens: { id: string; texto: string; ordem: number }[], respostas: RespostaItem[]) {
  const porItem = new Map(respostas.map((r) => [r.itemId, r]));
  return itens.map((item) => {
    const r = porItem.get(item.id);
    return { texto: item.texto, ordem: item.ordem, conforme: r?.conforme ?? null, observacao: r?.observacao?.trim() || null } satisfies RespostaChecklist & { ordem: number };
  });
}

/** R7 — retirada com checklist completo e termo aceito. */
export async function registrarRetirada(gestorId: string, loanId: string, respostas: RespostaItem[], termoAceito: boolean, agora = new Date()) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    exigirTransicao(loan.status, "RETIRAR");
    if (!podeRetirar(loan, hojeNoFuso(agora))) throw new ErroDominio("RETIRADA_ANTECIPADA");
    if (!loan.unit || !STATUS_OPERACIONAIS.includes(loan.unit.status)) throw new ErroDominio("UNIDADE_INDISPONIVEL");
    if (!termoAceito) throw new ErroDominio("TERMO_NAO_ACEITO");

    const itens = montarRespostas(loan.equipment.category.checklistItems, respostas);
    const r = resultadoChecklist(itens);
    if (r.falha) throw ErroDominio.de(r.falha);

    await trocarStatus(tx, loanId, "APROVADO", { status: "RETIRADO", retiradoEm: agora, termoAceitoEm: agora });
    await tx.loanCheck.createMany({
      data: itens.map((i) => ({ loanId, tipo: "RETIRADA" as const, texto: i.texto, conforme: i.conforme === true, observacao: i.observacao, ordem: i.ordem })),
    });
    await tx.unit.update({ where: { id: loan.unit.id }, data: { status: "EMPRESTADA" } });
    await registrarEvento(tx, {
      tipo: "EMPRESTIMO_RETIRADO",
      atorId: gestorId,
      loanId,
      unitId: loan.unit.id,
      descricao: `Retirada por ${loan.user.nome}; termo aceito. Checklist: ${r.total - r.naoConformidades} de ${r.total} conformes`,
    });
  });
}

/** R8 — devolução com checklist comparativo. */
export async function registrarDevolucao(gestorId: string, loanId: string, respostas: RespostaItem[], agora = new Date()) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    exigirTransicao(loan.status, "DEVOLVER");
    if (!loan.unit) throw new ErroDominio("UNIDADE_INDISPONIVEL");

    const itens = montarRespostas(loan.equipment.category.checklistItems, respostas);
    const r = resultadoChecklist(itens);
    if (r.falha) throw ErroDominio.de(r.falha);
    const comOcorrencia = r.naoConformidades > 0;

    await trocarStatus(tx, loanId, "RETIRADO", { status: "DEVOLVIDO", devolvidoEm: agora, possuiOcorrencia: comOcorrencia });
    await tx.loanCheck.createMany({
      data: itens.map((i) => ({ loanId, tipo: "DEVOLUCAO" as const, texto: i.texto, conforme: i.conforme === true, observacao: i.observacao, ordem: i.ordem })),
    });
    await tx.unit.update({ where: { id: loan.unit.id }, data: { status: r.statusUnidade } });

    if (comOcorrencia) {
      const problemas = itens.filter((i) => i.conforme === false).map((i) => `${i.texto}: ${i.observacao}`);
      await registrarEvento(tx, {
        tipo: "EMPRESTIMO_DEVOLVIDO",
        atorId: gestorId,
        loanId,
        unitId: loan.unit.id,
        descricao: `Devolvido por ${loan.user.nome} com ${r.naoConformidades} não conformidade(s); unidade enviada para manutenção`,
      });
      await notificar(tx, {
        userId: loan.userId,
        tipo: "DEVOLUCAO_OCORRENCIA",
        titulo: "Devolução com ocorrência",
        mensagem: `A devolução de ${loan.equipment.nome} registrou: ${problemas.join("; ")}`,
        link: `/emprestimos/${loanId}`,
      });
    } else {
      await registrarEvento(tx, {
        tipo: "EMPRESTIMO_DEVOLVIDO",
        atorId: gestorId,
        loanId,
        unitId: loan.unit.id,
        descricao: `Devolvido por ${loan.user.nome} sem pendências; unidade disponível`,
      });
      await avisarProximoDaFila(tx, loan.equipmentId);
    }
    return { comOcorrencia, statusUnidade: r.statusUnidade };
  });
}

/** Lembrete manual de atraso: no máximo um por empréstimo por dia. */
export async function enviarLembreteAtraso(gestorId: string, loanId: string, agora = new Date()) {
  return prisma.$transaction(async (tx) => {
    const loan = await carregar(tx, loanId);
    const dia = hojeNoFuso(agora);
    if (!estaAtrasado(loan, dia)) throw new ErroDominio("TRANSICAO_INVALIDA", "Só é possível notificar empréstimos atrasados.");
    if (!podeEnviarLembrete(loan.ultimoLembreteEm ? diaNoFuso(loan.ultimoLembreteEm) : null, dia)) throw new ErroDominio("LEMBRETE_JA_ENVIADO");
    await tx.loan.update({ where: { id: loanId }, data: { ultimoLembreteEm: agora } });
    await notificar(tx, {
      userId: loan.userId,
      tipo: "LEMBRETE_ATRASO",
      titulo: "Devolução atrasada",
      mensagem: `O prazo de ${loan.equipment.nome} terminou em ${formatarDia(loan.dataFim)}. Procure a TI para devolver.`,
      link: `/emprestimos/${loanId}`,
    });
    await registrarEvento(tx, { tipo: "LEMBRETE_ENVIADO", atorId: gestorId, loanId, unitId: loan.unitId ?? undefined, descricao: `Lembrete de atraso enviado a ${loan.user.nome}` });
  });
}
