import type { Tx } from "@/server/db";

export type TipoEvento =
  | "EMPRESTIMO_SOLICITADO"
  | "EMPRESTIMO_APROVADO"
  | "EMPRESTIMO_RECUSADO"
  | "EMPRESTIMO_CANCELADO"
  | "EMPRESTIMO_RETIRADO"
  | "EMPRESTIMO_DEVOLVIDO"
  | "LEMBRETE_ENVIADO"
  | "UNIDADE_CRIADA"
  | "UNIDADE_EDITADA"
  | "MANUTENCAO_CONCLUIDA"
  | "UNIDADE_BAIXADA";

export type TipoNotificacao = "PEDIDO_APROVADO" | "PEDIDO_RECUSADO" | "FILA_SUA_VEZ" | "DEVOLUCAO_OCORRENCIA" | "LEMBRETE_ATRASO";

export function registrarEvento(
  tx: Tx,
  e: { tipo: TipoEvento; atorId: string; descricao: string; loanId?: string; unitId?: string; criadoEm?: Date },
) {
  return tx.event.create({ data: e });
}

export function notificar(tx: Tx, n: { userId: string; tipo: TipoNotificacao; titulo: string; mensagem: string; link?: string }) {
  return tx.notification.create({ data: n });
}
