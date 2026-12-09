import { prisma } from "@/server/db";
import { STATUS_ATIVOS } from "@/lib/domain";

const incluirResumo = {
  equipment: { select: { id: true, nome: true, imagemUrl: true, category: { select: { slug: true, nome: true } } } },
  unit: { select: { id: true, patrimonio: true } },
} as const;

export async function meusEmprestimos(userId: string) {
  const todos = await prisma.loan.findMany({
    where: { userId },
    include: incluirResumo,
    orderBy: [{ dataInicio: "asc" }],
  });
  const ativos = todos.filter((l) => STATUS_ATIVOS.includes(l.status));
  const historico = todos.filter((l) => !STATUS_ATIVOS.includes(l.status)).sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());
  return { ativos, historico };
}

export type EmprestimoResumo = Awaited<ReturnType<typeof meusEmprestimos>>["ativos"][number];

export async function detalheEmprestimo(id: string) {
  return prisma.loan.findUnique({
    where: { id },
    include: {
      ...incluirResumo,
      user: { select: { id: true, nome: true, email: true, departamento: true } },
      aprovadoPor: { select: { nome: true } },
      checks: { orderBy: [{ tipo: "asc" }, { ordem: "asc" }] },
      events: { orderBy: { criadoEm: "asc" }, include: { ator: { select: { nome: true } } } },
    },
  });
}

export type DetalheEmprestimo = NonNullable<Awaited<ReturnType<typeof detalheEmprestimo>>>;
