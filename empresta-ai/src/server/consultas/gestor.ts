import { prisma } from "@/server/db";
import { STATUS_ATIVOS, diaNoFuso, diferencaEmDias, hoje as hojeNoFuso, somarDias } from "@/lib/domain";
import type { Prisma } from "@/generated/prisma/client";

const incluir = {
  user: { select: { id: true, nome: true, departamento: true } },
  equipment: { select: { id: true, nome: true, prazoMaximoDias: true, category: { select: { slug: true, nome: true } } } },
  unit: { select: { id: true, patrimonio: true, status: true } },
} satisfies Prisma.LoanInclude;

export type LoanGestor = Prisma.LoanGetPayload<{ include: typeof incluir }>;

export async function painelGestor() {
  const hoje = hojeNoFuso();
  const [pendentes, paraRetirar, paraDevolver, atrasados, manutencao, unidades, emprestadas] = await Promise.all([
    prisma.loan.findMany({ where: { status: "SOLICITADO" }, include: incluir, orderBy: { criadoEm: "asc" } }),
    prisma.loan.findMany({ where: { status: "APROVADO", dataInicio: { lte: hoje } }, include: incluir, orderBy: { dataInicio: "asc" } }),
    prisma.loan.findMany({ where: { status: "RETIRADO", dataFim: hoje }, include: incluir }),
    prisma.loan.findMany({ where: { status: "RETIRADO", dataFim: { lt: hoje } }, include: incluir, orderBy: { dataFim: "asc" } }),
    prisma.unit.count({ where: { status: "MANUTENCAO" } }),
    prisma.unit.count({ where: { status: { not: "BAIXADA" } } }),
    prisma.unit.count({ where: { status: "EMPRESTADA" } }),
  ]);
  return {
    hoje,
    pendentes,
    paraRetirar,
    paraDevolver,
    atrasados: atrasados.map((l) => ({ ...l, lembreteHoje: !!l.ultimoLembreteEm && diaNoFuso(l.ultimoLembreteEm).getTime() === hoje.getTime() })),
    manutencao,
    taxaUso: unidades ? Math.round((emprestadas / unidades) * 100) : 0,
  };
}

export type FiltroSolicitacoes = { status?: string; q?: string };

export async function listarSolicitacoes(f: FiltroSolicitacoes) {
  const hoje = hojeNoFuso();
  const where: Prisma.LoanWhereInput =
    f.status === "ATRASADO"
      ? { status: "RETIRADO", dataFim: { lt: hoje } }
      : f.status === "ENCERRADOS"
        ? { status: { in: ["DEVOLVIDO", "RECUSADO", "CANCELADO"] } }
        : f.status && ["SOLICITADO", "APROVADO", "RETIRADO"].includes(f.status)
          ? { status: f.status as LoanGestor["status"] }
          : {};
  const loans = await prisma.loan.findMany({
    where,
    include: incluir,
    orderBy: [{ criadoEm: "desc" }],
    take: 200,
  });
  const termo = f.q?.trim().toLowerCase();
  const filtrados = termo
    ? loans.filter((l) => [l.user.nome, l.equipment.nome, l.unit?.patrimonio ?? "", l.user.departamento].join(" ").toLowerCase().includes(termo))
    : loans;
  // Pendentes primeiro, mais antigos antes (fila de trabalho).
  return filtrados.sort((a, b) => {
    const pa = a.status === "SOLICITADO" ? 0 : 1;
    const pb = b.status === "SOLICITADO" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return pa === 0 ? a.criadoEm.getTime() - b.criadoEm.getTime() : b.criadoEm.getTime() - a.criadoEm.getTime();
  });
}


export type FiltroMovimentacao = "hoje" | "semana" | "atrasados" | "todos";

export async function listarMovimentacoes(filtro: FiltroMovimentacao) {
  const hoje = hojeNoFuso();
  const semana = somarDias(hoje, 7);
  const retirarWhere: Prisma.LoanWhereInput =
    filtro === "hoje" ? { dataInicio: { lte: hoje } } : filtro === "semana" ? { dataInicio: { lte: semana } } : filtro === "atrasados" ? { id: "__nenhum__" } : {};
  const devolverWhere: Prisma.LoanWhereInput =
    filtro === "hoje" ? { dataFim: { lte: hoje } } : filtro === "semana" ? { dataFim: { lte: semana } } : filtro === "atrasados" ? { dataFim: { lt: hoje } } : {};
  const [retirar, devolver] = await Promise.all([
    prisma.loan.findMany({ where: { status: "APROVADO", ...retirarWhere }, include: incluir, orderBy: { dataInicio: "asc" } }),
    prisma.loan.findMany({ where: { status: "RETIRADO", ...devolverWhere }, include: incluir, orderBy: { dataFim: "asc" } }),
  ]);
  return { hoje, retirar, devolver };
}

/** Empréstimo para as telas de retirada/devolução, com checklist atual e o registro de saída. */
export async function emprestimoParaConferencia(id: string) {
  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      ...incluir,
      equipment: { select: { id: true, nome: true, prazoMaximoDias: true, category: { select: { slug: true, nome: true, checklistItems: { orderBy: { ordem: "asc" } } } } } },
      unit: { select: { id: true, patrimonio: true, numeroSerie: true, status: true, conservacao: true } },
      checks: { orderBy: { ordem: "asc" } },
    },
  });
  if (!loan) return null;
  return { ...loan, diasAteFim: diferencaEmDias(loan.dataFim, hojeNoFuso()) };
}

export { STATUS_ATIVOS };
