import { prisma } from "@/server/db";

export async function marcarAviso(userId: string, id: string, lida: boolean) {
  await prisma.notification.updateMany({ where: { id, userId }, data: { lida } });
}

export async function marcarTodosAvisosComoLidos(userId: string) {
  await prisma.notification.updateMany({ where: { userId, lida: false }, data: { lida: true } });
}
