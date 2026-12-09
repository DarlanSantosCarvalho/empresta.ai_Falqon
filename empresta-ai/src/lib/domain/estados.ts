import { diferencaEmDias } from "./datas";
import type { StatusEmprestimo } from "./tipos";

export type Acao = "APROVAR" | "RECUSAR" | "CANCELAR" | "RETIRAR" | "DEVOLVER";

/** Máquina de estados do §3. */
const TRANSICOES: Record<StatusEmprestimo, Partial<Record<Acao, StatusEmprestimo>>> = {
  SOLICITADO: { APROVAR: "APROVADO", RECUSAR: "RECUSADO", CANCELAR: "CANCELADO" },
  APROVADO: { RETIRAR: "RETIRADO", CANCELAR: "CANCELADO" },
  RETIRADO: { DEVOLVER: "DEVOLVIDO" },
  DEVOLVIDO: {},
  RECUSADO: {},
  CANCELADO: {},
};

export function podeTransicionar(de: StatusEmprestimo, acao: Acao): boolean {
  return TRANSICOES[de][acao] !== undefined;
}

export function proximoStatus(de: StatusEmprestimo, acao: Acao): StatusEmprestimo | null {
  return TRANSICOES[de][acao] ?? null;
}

type EmprestimoBasico = { status: StatusEmprestimo; dataInicio: Date; dataFim: Date };

/** Atrasado é derivado: RETIRADO e dataFim < hoje. */
export function estaAtrasado(e: Pick<EmprestimoBasico, "status" | "dataFim">, hoje: Date): boolean {
  return e.status === "RETIRADO" && e.dataFim.getTime() < hoje.getTime();
}

export function statusVisual(e: Pick<EmprestimoBasico, "status" | "dataFim">, hoje: Date): StatusEmprestimo | "ATRASADO" {
  return estaAtrasado(e, hoje) ? "ATRASADO" : e.status;
}

/** R7 — retirada só para APROVADO com dataInicio ≤ hoje. */
export function podeRetirar(e: Pick<EmprestimoBasico, "status" | "dataInicio">, hoje: Date): boolean {
  return e.status === "APROVADO" && e.dataInicio.getTime() <= hoje.getTime();
}

/** Dias de atraso (0 se não atrasado). */
export function diasDeAtraso(e: Pick<EmprestimoBasico, "status" | "dataFim">, hoje: Date): number {
  return estaAtrasado(e, hoje) ? diferencaEmDias(hoje, e.dataFim) : 0;
}

/** Progresso do prazo (0–1) para a barra de progresso. */
export function progressoDoPrazo(e: Pick<EmprestimoBasico, "dataInicio" | "dataFim">, hoje: Date): number {
  const total = diferencaEmDias(e.dataFim, e.dataInicio) + 1;
  const decorrido = diferencaEmDias(hoje, e.dataInicio) + 1;
  return Math.min(1, Math.max(0, decorrido / total));
}

/** "Vence em breve": retirado e termina hoje ou amanhã. */
export function venceEmBreve(e: Pick<EmprestimoBasico, "status" | "dataFim">, hoje: Date): boolean {
  const resta = diferencaEmDias(e.dataFim, hoje);
  return e.status === "RETIRADO" && resta >= 0 && resta <= 2;
}

/** Lembrete de atraso: no máximo um por empréstimo por dia (no fuso da empresa). */
export function podeEnviarLembrete(ultimoLembreteDia: Date | null, hoje: Date): boolean {
  return ultimoLembreteDia === null || ultimoLembreteDia.getTime() < hoje.getTime();
}
