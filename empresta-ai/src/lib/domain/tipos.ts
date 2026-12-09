/** Tipos do domínio, independentes do Prisma (compatíveis com os enums do schema). */
export type StatusEmprestimo = "SOLICITADO" | "APROVADO" | "RETIRADO" | "DEVOLVIDO" | "RECUSADO" | "CANCELADO";
export type StatusUnidade = "DISPONIVEL" | "EMPRESTADA" | "MANUTENCAO" | "BAIXADA";
export type StatusFila = "AGUARDANDO" | "AVISADO" | "ATENDIDO" | "SAIU";

export type Periodo = { inicio: Date; fim: Date };

/** Status que consomem capacidade do equipamento (R2, R3). */
export const STATUS_ATIVOS: readonly StatusEmprestimo[] = ["SOLICITADO", "APROVADO", "RETIRADO"];
/** Status que reservam uma unidade específica (R5). */
export const STATUS_COM_UNIDADE: readonly StatusEmprestimo[] = ["APROVADO", "RETIRADO"];
/** Unidades que contam no acervo operacional (R3). */
export const STATUS_OPERACIONAIS: readonly StatusUnidade[] = ["DISPONIVEL", "EMPRESTADA"];
/** Entradas de fila ativas (R9). */
export const FILA_ATIVA: readonly StatusFila[] = ["AGUARDANDO", "AVISADO"];

export const LIMITE_EMPRESTIMOS_ATIVOS = 3;
