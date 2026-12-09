import { falha, type Falha } from "./erros";
import { FILA_ATIVA, type StatusFila } from "./tipos";

export type EntradaFila = { id: string; userId: string; status: StatusFila; criadoEm: Date };

function ordenar<E extends EntradaFila>(entradas: E[]): E[] {
  return [...entradas].sort((a, b) => a.criadoEm.getTime() - b.criadoEm.getTime());
}

/** R9 — primeiro da fila (por ordem de chegada) que ainda não foi avisado. */
export function proximoDaFila<E extends EntradaFila>(entradas: E[]): E | null {
  return ordenar(entradas).find((e) => e.status === "AGUARDANDO") ?? null;
}

/** Posição (1-based) entre as entradas ativas; null se a entrada não está ativa. */
export function posicaoNaFila(entradas: EntradaFila[], entradaId: string): number | null {
  const ativas = ordenar(entradas).filter((e) => FILA_ATIVA.includes(e.status));
  const i = ativas.findIndex((e) => e.id === entradaId);
  return i === -1 ? null : i + 1;
}

/** Um colaborador tem no máximo uma entrada ativa por equipamento. */
export function podeEntrarNaFila(entradasDoUsuarioNoEquipamento: EntradaFila[]): Falha | null {
  return entradasDoUsuarioNoEquipamento.some((e) => FILA_ATIVA.includes(e.status)) ? falha("JA_NA_FILA") : null;
}
