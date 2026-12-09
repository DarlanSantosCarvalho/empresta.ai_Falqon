import { prisma } from "@/server/db";
import { FILA_ATIVA, posicaoNaFila } from "@/lib/domain";

export async function minhasFilas(userId: string) {
  const minhas = await prisma.waitlistEntry.findMany({
    where: { userId, status: { in: [...FILA_ATIVA] } },
    orderBy: { criadoEm: "asc" },
    include: {
      equipment: {
        select: {
          id: true,
          nome: true,
          imagemUrl: true,
          category: { select: { slug: true, nome: true } },
          waitlist: { where: { status: { in: [...FILA_ATIVA] } }, select: { id: true, userId: true, status: true, criadoEm: true } },
        },
      },
    },
  });
  return minhas.map((m) => ({
    id: m.id,
    status: m.status,
    criadoEm: m.criadoEm,
    avisadoEm: m.avisadoEm,
    equipamento: { id: m.equipment.id, nome: m.equipment.nome, imagemUrl: m.equipment.imagemUrl, categoria: m.equipment.category },
    posicao: posicaoNaFila(m.equipment.waitlist, m.id) ?? 0,
    tamanho: m.equipment.waitlist.length,
  }));
}

export async function meusAvisos(userId: string) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { criadoEm: "desc" }, take: 100 });
}
