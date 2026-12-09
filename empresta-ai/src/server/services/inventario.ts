import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { ErroDominio, STATUS_COM_UNIDADE, hoje as hojeNoFuso } from "@/lib/domain";
import { avisarProximoDaFila } from "./fila";
import { registrarEvento } from "./registro";

export type DadosEquipamento = {
  categoryId: string;
  nome: string;
  marca: string;
  descricao: string;
  especificacoes: Record<string, string>;
  imagemUrl?: string | null;
  prazoMaximoDias: number;
  ativo: boolean;
};

export async function salvarEquipamento(id: string | null, dados: DadosEquipamento) {
  const data = { ...dados, especificacoes: JSON.stringify(dados.especificacoes), imagemUrl: dados.imagemUrl || null };
  if (id) return prisma.equipment.update({ where: { id }, data });
  return prisma.equipment.create({ data });
}

export type DadosUnidade = { patrimonio: string; numeroSerie: string; conservacao: string; observacoes?: string | null };

export async function salvarUnidade(gestorId: string, equipmentId: string, unitId: string | null, dados: DadosUnidade) {
  try {
    return await prisma.$transaction(async (tx) => {
      const data = { ...dados, patrimonio: dados.patrimonio.trim().toUpperCase(), observacoes: dados.observacoes?.trim() || null };
      if (unitId) {
        const u = await tx.unit.update({ where: { id: unitId }, data });
        await registrarEvento(tx, { tipo: "UNIDADE_EDITADA", atorId: gestorId, unitId, descricao: `Dados da unidade atualizados (conservação: ${u.conservacao})` });
        return u;
      }
      const u = await tx.unit.create({ data: { ...data, equipmentId } });
      await registrarEvento(tx, { tipo: "UNIDADE_CRIADA", atorId: gestorId, unitId: u.id, descricao: `Unidade ${u.patrimonio} incluída no acervo` });
      await avisarProximoDaFila(tx, equipmentId);
      return u;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ErroDominio("PATRIMONIO_DUPLICADO");
    throw e;
  }
}

/** Gestor conclui manutenção → DISPONIVEL, e o primeiro da fila é avisado. */
export async function concluirManutencao(gestorId: string, unitId: string, observacao?: string) {
  return prisma.$transaction(async (tx) => {
    const r = await tx.unit.updateMany({ where: { id: unitId, status: "MANUTENCAO" }, data: { status: "DISPONIVEL" } });
    if (r.count !== 1) throw new ErroDominio("TRANSICAO_INVALIDA", "A unidade não está em manutenção.");
    const u = await tx.unit.findUniqueOrThrow({ where: { id: unitId } });
    await registrarEvento(tx, {
      tipo: "MANUTENCAO_CONCLUIDA",
      atorId: gestorId,
      unitId,
      descricao: observacao?.trim() ? `Manutenção concluída: ${observacao.trim()}` : "Manutenção concluída; unidade disponível",
    });
    await avisarProximoDaFila(tx, u.equipmentId);
  });
}

/** Baixa: a unidade sai do acervo. Não pode ter reservas aprovadas ou em andamento. */
export async function darBaixa(gestorId: string, unitId: string, motivo: string, agora = new Date()) {
  const texto = motivo.trim();
  if (texto.length < 3) throw new ErroDominio("DADOS_INVALIDOS", "Informe o motivo da baixa.");
  return prisma.$transaction(async (tx) => {
    const u = await tx.unit.findUnique({ where: { id: unitId } });
    if (!u) throw new ErroDominio("NAO_ENCONTRADO");
    if (u.status === "BAIXADA" || u.status === "EMPRESTADA") throw new ErroDominio("TRANSICAO_INVALIDA", "Só é possível dar baixa em unidade disponível ou em manutenção.");
    const reservas = await tx.loan.count({
      where: { unitId, status: { in: [...STATUS_COM_UNIDADE] }, dataFim: { gte: hojeNoFuso(agora) } },
    });
    if (reservas > 0) throw new ErroDominio("UNIDADE_COM_RESERVA");
    await tx.unit.update({ where: { id: unitId }, data: { status: "BAIXADA", observacoes: texto } });
    await registrarEvento(tx, { tipo: "UNIDADE_BAIXADA", atorId: gestorId, unitId, descricao: `Baixa do acervo: ${texto}` });
  });
}
