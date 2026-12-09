import { describe, expect, it } from "vitest";
import { parseDia } from "./datas";
import { periodosSobrepoem, validarPeriodo, duracaoEmDias } from "./periodo";
import { capacidadeNoPeriodo, contarSobrepostos, disponibilidadePorDia, validarPedido, verificarLimite, type EmprestimoNoPeriodo } from "./disponibilidade";
import { diasDeAtraso, estaAtrasado, podeEnviarLembrete, podeRetirar, podeTransicionar, progressoDoPrazo, proximoStatus, statusVisual } from "./estados";
import { escolherUnidadeLivre, unidadeLivre, type ReservaDeUnidade } from "./unidades";
import { resultadoChecklist } from "./checklist";
import { podeEntrarNaFila, posicaoNaFila, proximoDaFila, type EntradaFila } from "./fila";
import type { StatusEmprestimo } from "./tipos";

const d = (s: string) => parseDia(s)!;
const p = (a: string, b: string) => ({ inicio: d(a), fim: d(b) });
const HOJE = d("2026-12-09");

describe("periodosSobrepoem (R4)", () => {
  it("considera sobrepostos períodos que se tocam no mesmo dia", () => {
    expect(periodosSobrepoem(p("2026-12-01", "2026-12-05"), p("2026-12-05", "2026-12-10"))).toBe(true);
    expect(periodosSobrepoem(p("2026-12-05", "2026-12-10"), p("2026-12-01", "2026-12-05"))).toBe(true);
  });
  it("não sobrepõe períodos consecutivos", () => {
    expect(periodosSobrepoem(p("2026-12-01", "2026-12-04"), p("2026-12-05", "2026-12-10"))).toBe(false);
  });
  it("detecta período contido em outro", () => {
    expect(periodosSobrepoem(p("2026-12-01", "2026-12-31"), p("2026-12-10", "2026-12-10"))).toBe(true);
  });
  it("períodos de 1 dia só se sobrepõem no mesmo dia", () => {
    expect(periodosSobrepoem(p("2026-12-10", "2026-12-10"), p("2026-12-10", "2026-12-10"))).toBe(true);
    expect(periodosSobrepoem(p("2026-12-10", "2026-12-10"), p("2026-12-11", "2026-12-11"))).toBe(false);
  });
});

describe("validarPeriodo (R1)", () => {
  it("aceita período de 1 dia começando hoje", () => {
    expect(duracaoEmDias(p("2026-12-09", "2026-12-09"))).toBe(1);
    expect(validarPeriodo(p("2026-12-09", "2026-12-09"), 7, HOJE)).toBeNull();
  });
  it("aceita exatamente o prazo máximo", () => {
    expect(validarPeriodo(p("2026-12-09", "2026-12-15"), 7, HOJE)).toBeNull();
  });
  it("bloqueia período acima do prazo máximo", () => {
    const f = validarPeriodo(p("2026-12-09", "2026-12-16"), 7, HOJE);
    expect(f?.codigo).toBe("PRAZO_EXCEDIDO");
    expect(f?.mensagem).toContain("7 dias");
  });
  it("bloqueia data de início no passado", () => {
    expect(validarPeriodo(p("2026-12-08", "2026-12-10"), 7, HOJE)?.codigo).toBe("DATA_PASSADA");
  });
  it("bloqueia fim antes do início", () => {
    expect(validarPeriodo(p("2026-12-12", "2026-12-11"), 7, HOJE)?.codigo).toBe("FIM_ANTES_INICIO");
  });
  it("bloqueia datas inválidas", () => {
    expect(validarPeriodo({ inicio: new Date("x"), fim: HOJE }, 7, HOJE)?.codigo).toBe("DATA_INVALIDA");
  });
});

const emp = (a: string, b: string, status: StatusEmprestimo = "APROVADO"): EmprestimoNoPeriodo => ({ ...p(a, b), status });

describe("capacidade e disponibilidade (R3)", () => {
  it("subtrai empréstimos sobrepostos das unidades operacionais", () => {
    expect(capacidadeNoPeriodo(3, 1)).toBe(2);
    expect(capacidadeNoPeriodo(2, 2)).toBe(0);
    expect(capacidadeNoPeriodo(1, 3)).toBe(0);
  });
  it("pedidos pendentes também consomem capacidade; encerrados não", () => {
    const lista = [
      emp("2026-12-10", "2026-12-12", "SOLICITADO"),
      emp("2026-12-10", "2026-12-12", "RETIRADO"),
      emp("2026-12-10", "2026-12-12", "CANCELADO"),
      emp("2026-12-10", "2026-12-12", "RECUSADO"),
      emp("2026-12-10", "2026-12-12", "DEVOLVIDO"),
    ];
    expect(contarSobrepostos(lista, p("2026-12-12", "2026-12-20"))).toBe(2);
  });
  it("calcula disponibilidade dia a dia", () => {
    const dias = disponibilidadePorDia(2, [emp("2026-12-10", "2026-12-11"), emp("2026-12-11", "2026-12-11", "SOLICITADO")], HOJE, 4);
    expect(dias.map((x) => x.livres)).toEqual([2, 1, 0, 2]);
    expect(dias).toHaveLength(4);
  });
  it("sem unidades operacionais nada fica livre", () => {
    expect(disponibilidadePorDia(0, [], HOJE, 3).every((x) => x.livres === 0)).toBe(true);
  });
});

describe("limite por pessoa (R2)", () => {
  it("permite até 2 ativos e bloqueia no 3º já existente", () => {
    expect(verificarLimite(2)).toBeNull();
    expect(verificarLimite(3)?.codigo).toBe("LIMITE_ATINGIDO");
    expect(verificarLimite(4)?.codigo).toBe("LIMITE_ATINGIDO");
  });
});

describe("validarPedido", () => {
  const base = {
    periodo: p("2026-12-10", "2026-12-12"),
    prazoMaximoDias: 7,
    hoje: HOJE,
    ativosDoUsuario: 0,
    unidadesOperacionais: 1,
    emprestimosDoEquipamento: [] as EmprestimoNoPeriodo[],
  };
  it("aprova pedido válido", () => expect(validarPedido(base)).toBeNull());
  it("bloqueia sem disponibilidade", () => {
    expect(validarPedido({ ...base, emprestimosDoEquipamento: [emp("2026-12-12", "2026-12-14", "SOLICITADO")] })?.codigo).toBe("SEM_DISPONIBILIDADE");
  });
  it("prioriza erro de período sobre limite", () => {
    expect(validarPedido({ ...base, periodo: p("2026-12-01", "2026-12-02"), ativosDoUsuario: 3 })?.codigo).toBe("DATA_PASSADA");
  });
  it("bloqueia acima do limite de 3", () => {
    expect(validarPedido({ ...base, ativosDoUsuario: 3 })?.codigo).toBe("LIMITE_ATINGIDO");
  });
});

describe("máquina de estados (§3)", () => {
  it("permite as transições do ciclo de vida", () => {
    expect(proximoStatus("SOLICITADO", "APROVAR")).toBe("APROVADO");
    expect(proximoStatus("SOLICITADO", "RECUSAR")).toBe("RECUSADO");
    expect(proximoStatus("SOLICITADO", "CANCELAR")).toBe("CANCELADO");
    expect(proximoStatus("APROVADO", "CANCELAR")).toBe("CANCELADO");
    expect(proximoStatus("APROVADO", "RETIRAR")).toBe("RETIRADO");
    expect(proximoStatus("RETIRADO", "DEVOLVER")).toBe("DEVOLVIDO");
  });
  it("proíbe transições fora do fluxo", () => {
    expect(podeTransicionar("SOLICITADO", "RETIRAR")).toBe(false);
    expect(podeTransicionar("APROVADO", "RECUSAR")).toBe(false);
    expect(podeTransicionar("APROVADO", "APROVAR")).toBe(false);
    expect(podeTransicionar("RETIRADO", "CANCELAR")).toBe(false);
    expect(podeTransicionar("DEVOLVIDO", "DEVOLVER")).toBe(false);
    expect(podeTransicionar("RECUSADO", "APROVAR")).toBe(false);
    expect(podeTransicionar("CANCELADO", "APROVAR")).toBe(false);
  });
  it("deriva atrasado só para retirado com fim antes de hoje", () => {
    expect(estaAtrasado({ status: "RETIRADO", dataFim: d("2026-12-08") }, HOJE)).toBe(true);
    expect(estaAtrasado({ status: "RETIRADO", dataFim: HOJE }, HOJE)).toBe(false);
    expect(estaAtrasado({ status: "APROVADO", dataFim: d("2026-12-01") }, HOJE)).toBe(false);
    expect(statusVisual({ status: "RETIRADO", dataFim: d("2026-12-01") }, HOJE)).toBe("ATRASADO");
    expect(diasDeAtraso({ status: "RETIRADO", dataFim: d("2026-12-06") }, HOJE)).toBe(3);
  });
  it("retirada só a partir da data de início (R7)", () => {
    expect(podeRetirar({ status: "APROVADO", dataInicio: HOJE }, HOJE)).toBe(true);
    expect(podeRetirar({ status: "APROVADO", dataInicio: d("2026-12-10") }, HOJE)).toBe(false);
    expect(podeRetirar({ status: "SOLICITADO", dataInicio: HOJE }, HOJE)).toBe(false);
  });
  it("calcula progresso do prazo entre 0 e 1", () => {
    expect(progressoDoPrazo({ dataInicio: d("2026-12-09"), dataFim: d("2026-12-18") }, HOJE)).toBeCloseTo(0.1);
    expect(progressoDoPrazo({ dataInicio: d("2026-12-01"), dataFim: d("2026-12-05") }, HOJE)).toBe(1);
    expect(progressoDoPrazo({ dataInicio: d("2026-12-20"), dataFim: d("2026-12-25") }, HOJE)).toBe(0);
  });
  it("limita lembrete a um por dia", () => {
    expect(podeEnviarLembrete(null, HOJE)).toBe(true);
    expect(podeEnviarLembrete(d("2026-12-08"), HOJE)).toBe(true);
    expect(podeEnviarLembrete(HOJE, HOJE)).toBe(false);
  });
});

describe("escolherUnidadeLivre (R5)", () => {
  const unidades = [
    { id: "u1", status: "EMPRESTADA" as const },
    { id: "u2", status: "DISPONIVEL" as const },
    { id: "u3", status: "MANUTENCAO" as const },
    { id: "u4", status: "DISPONIVEL" as const },
  ];
  const reservas: ReservaDeUnidade[] = [
    { unitId: "u1", status: "RETIRADO", ...p("2026-12-01", "2026-12-12") },
    { unitId: "u2", status: "APROVADO", ...p("2026-12-12", "2026-12-14") },
    { unitId: "u4", status: "CANCELADO", ...p("2026-12-10", "2026-12-20") },
    { unitId: null, status: "SOLICITADO", ...p("2026-12-10", "2026-12-20") },
  ];
  it("sugere a primeira unidade operacional sem reserva sobreposta", () => {
    expect(escolherUnidadeLivre(unidades, reservas, p("2026-12-10", "2026-12-12"))?.id).toBe("u4");
    expect(escolherUnidadeLivre(unidades, reservas, p("2026-12-15", "2026-12-16"))?.id).toBe("u1");
  });
  it("ignora unidades em manutenção e baixadas", () => {
    expect(unidadeLivre(unidades[2], [], p("2026-12-10", "2026-12-10"))).toBe(false);
    expect(unidadeLivre({ id: "x", status: "BAIXADA" }, [], p("2026-12-10", "2026-12-10"))).toBe(false);
  });
  it("bloqueia reserva que encosta no mesmo dia", () => {
    expect(unidadeLivre(unidades[1], reservas, p("2026-12-09", "2026-12-12"))).toBe(false);
  });
  it("retorna null quando não há unidade livre", () => {
    expect(escolherUnidadeLivre([unidades[0]], reservas, p("2026-12-10", "2026-12-10"))).toBeNull();
  });
});

describe("resultadoChecklist (R8)", () => {
  it("fica incompleto com item sem resposta", () => {
    const r = resultadoChecklist([
      { texto: "A", conforme: true },
      { texto: "B", conforme: null },
    ]);
    expect(r.completo).toBe(false);
    expect(r.respondidos).toBe(1);
    expect(r.falha?.codigo).toBe("CHECKLIST_INCOMPLETO");
  });
  it("exige observação em não conforme", () => {
    const r = resultadoChecklist([
      { texto: "A", conforme: true },
      { texto: "B", conforme: false, observacao: "   " },
    ]);
    expect(r.completo).toBe(false);
    expect(r.falha?.codigo).toBe("OBSERVACAO_OBRIGATORIA");
  });
  it("tudo conforme libera a unidade", () => {
    const r = resultadoChecklist([
      { texto: "A", conforme: true },
      { texto: "B", conforme: true },
    ]);
    expect(r).toMatchObject({ completo: true, naoConformidades: 0, statusUnidade: "DISPONIVEL", falha: null });
  });
  it("qualquer não conformidade manda para manutenção", () => {
    const r = resultadoChecklist([
      { texto: "A", conforme: true },
      { texto: "B", conforme: false, observacao: "Tela trincada" },
    ]);
    expect(r).toMatchObject({ completo: true, naoConformidades: 1, statusUnidade: "MANUTENCAO", falha: null });
  });
  it("checklist vazio não pode ser concluído", () => {
    expect(resultadoChecklist([]).completo).toBe(false);
  });
});

describe("lista de espera (R9)", () => {
  const e = (id: string, status: EntradaFila["status"], dia: string, userId = id): EntradaFila => ({ id, userId, status, criadoEm: d(dia) });
  it("retorna null com fila vazia", () => {
    expect(proximoDaFila([])).toBeNull();
  });
  it("escolhe o mais antigo ainda não avisado", () => {
    const fila = [e("c", "AGUARDANDO", "2026-12-05"), e("a", "AVISADO", "2026-12-01"), e("b", "AGUARDANDO", "2026-12-03"), e("z", "SAIU", "2026-11-01")];
    expect(proximoDaFila(fila)?.id).toBe("b");
  });
  it("retorna null quando todos já foram avisados ou saíram", () => {
    expect(proximoDaFila([e("a", "AVISADO", "2026-12-01"), e("b", "ATENDIDO", "2026-12-02")])).toBeNull();
  });
  it("calcula a posição entre as entradas ativas", () => {
    const fila = [e("a", "SAIU", "2026-12-01"), e("b", "AVISADO", "2026-12-02"), e("c", "AGUARDANDO", "2026-12-03")];
    expect(posicaoNaFila(fila, "c")).toBe(2);
    expect(posicaoNaFila(fila, "a")).toBeNull();
  });
  it("permite só uma entrada ativa por equipamento", () => {
    expect(podeEntrarNaFila([e("a", "AGUARDANDO", "2026-12-01")])?.codigo).toBe("JA_NA_FILA");
    expect(podeEntrarNaFila([e("a", "SAIU", "2026-12-01"), e("b", "ATENDIDO", "2026-12-02")])).toBeNull();
  });
});
