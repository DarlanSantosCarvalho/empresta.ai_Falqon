import { prisma, type Tx } from "@/server/db";
import { ErroDominio, FILA_ATIVA, podeEntrarNaFila, proximoDaFila } from "@/lib/domain";
import { notificar } from "./registro";

/**
 * R9 — uma unidade foi liberada: avisa o primeiro da fila ainda não avisado
 * (AGUARDANDO → AVISADO) com a notificação "Chegou sua vez".
 */
export async function avisarProximoDaFila(tx: Tx, equipmentId: string, agora = new Date()) {
  const entradas = await tx.waitlistEntry.findMany({
    where: { equipmentId, status: { in: [...FILA_ATIVA] } },
    orderBy: { criadoEm: "asc" },
  });
  const proximo = proximoDaFila(entradas);
  if (!proximo) return null;
  const equipamento = await tx.equipment.findUniqueOrThrow({ where: { id: equipmentId }, select: { nome: true } });
  await tx.waitlistEntry.update({ where: { id: proximo.id }, data: { status: "AVISADO", avisadoEm: agora } });
  await notificar(tx, {
    userId: proximo.userId,
    tipo: "FILA_SUA_VEZ",
    titulo: "Chegou sua vez",
    mensagem: `Uma unidade de ${equipamento.nome} foi liberada. Faça seu pedido para garantir.`,
    link: `/catalogo/${equipmentId}`,
  });
  return proximo.id;
}

export async function entrarNaFila(userId: string, equipmentId: string, agora = new Date()) {
  return prisma.$transaction(async (tx) => {
    const equipamento = await tx.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipamento || !equipamento.ativo) throw new ErroDominio("EQUIPAMENTO_INATIVO");
    const minhas = await tx.waitlistEntry.findMany({ where: { userId, equipmentId } });
    const f = podeEntrarNaFila(minhas);
    if (f) throw ErroDominio.de(f);

    return tx.waitlistEntry.create({ data: { userId, equipmentId, criadoEm: agora } });
  });
}

export async function sairDaFila(userId: string, entradaId: string) {
  return prisma.$transaction(async (tx) => {
    const entrada = await tx.waitlistEntry.findUnique({ where: { id: entradaId } });
    if (!entrada) throw new ErroDominio("NAO_ENCONTRADO");
    if (entrada.userId !== userId) throw new ErroDominio("NAO_AUTORIZADO");
    if (!FILA_ATIVA.includes(entrada.status)) return entrada;
    const atualizada = await tx.waitlistEntry.update({ where: { id: entradaId }, data: { status: "SAIU" } });
    // Quem foi avisado e saiu libera a vez para o próximo.
    if (entrada.status === "AVISADO") await avisarProximoDaFila(tx, entrada.equipmentId);
    return atualizada;
  });
}
