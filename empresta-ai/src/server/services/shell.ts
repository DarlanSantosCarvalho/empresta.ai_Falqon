import { prisma } from "@/server/db";
import type { Contador } from "@/components/layout/nav";

export async function contadoresDoShell(userId: string, gestor: boolean): Promise<Record<Contador, number>> {
  const [emprestimos, fila, avisos, solicitacoes] = await Promise.all([
    prisma.loan.count({ where: { userId, status: { in: ["SOLICITADO", "APROVADO", "RETIRADO"] } } }),
    prisma.waitlistEntry.count({ where: { userId, status: { in: ["AGUARDANDO", "AVISADO"] } } }),
    prisma.notification.count({ where: { userId, lida: false } }),
    gestor ? prisma.loan.count({ where: { status: "SOLICITADO" } }) : Promise.resolve(0),
  ]);
  return { emprestimos, fila, avisos, solicitacoes };
}
