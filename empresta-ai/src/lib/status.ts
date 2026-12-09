import type { StatusEmprestimo, StatusUnidade, StatusFila } from "@/generated/prisma/enums";

export type StatusVisual = StatusEmprestimo | "ATRASADO" | StatusUnidade | StatusFila;

type Estilo = { rotulo: string; classe: string };

const ambar = "bg-status-requested text-status-requested-fg";
const azul = "bg-status-approved text-status-approved-fg";
const teal = "bg-status-checked-out text-status-checked-out-fg";
const vermelho = "bg-status-overdue text-status-overdue-fg";
const neutro = "bg-status-returned text-status-returned-fg";
const apagado = "bg-status-cancelled text-status-cancelled-fg";
const verde = "bg-status-available text-status-available-fg";

/** Mapeamento único de status → rótulo e cor. Nunca use cor sem o texto. */
export const STATUS: Record<StatusVisual, Estilo> = {
  SOLICITADO: { rotulo: "Solicitado", classe: ambar },
  APROVADO: { rotulo: "Aprovado", classe: azul },
  RETIRADO: { rotulo: "Retirado", classe: teal },
  ATRASADO: { rotulo: "Atrasado", classe: vermelho },
  DEVOLVIDO: { rotulo: "Devolvido", classe: neutro },
  RECUSADO: { rotulo: "Recusado", classe: apagado },
  CANCELADO: { rotulo: "Cancelado", classe: apagado },
  DISPONIVEL: { rotulo: "Disponível", classe: verde },
  EMPRESTADA: { rotulo: "Emprestada", classe: teal },
  MANUTENCAO: { rotulo: "Manutenção", classe: ambar },
  BAIXADA: { rotulo: "Baixada", classe: apagado },
  AGUARDANDO: { rotulo: "Aguardando", classe: ambar },
  AVISADO: { rotulo: "Sua vez", classe: teal },
  ATENDIDO: { rotulo: "Atendido", classe: neutro },
  SAIU: { rotulo: "Saiu", classe: apagado },
};
