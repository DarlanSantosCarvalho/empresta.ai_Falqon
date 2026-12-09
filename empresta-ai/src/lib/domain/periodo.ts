import { diferencaEmDias } from "./datas";
import { falha, type Falha } from "./erros";
import type { Periodo } from "./tipos";

/** R4 — datas inclusivas: períodos que se tocam no mesmo dia se sobrepõem. */
export function periodosSobrepoem(a: Periodo, b: Periodo): boolean {
  return a.inicio.getTime() <= b.fim.getTime() && b.inicio.getTime() <= a.fim.getTime();
}

/** Duração em dias inclusivos. */
export function duracaoEmDias(p: Periodo): number {
  return diferencaEmDias(p.fim, p.inicio) + 1;
}

/** R1 — início ≥ hoje, fim ≥ início, duração ≤ prazo máximo. */
export function validarPeriodo(p: Periodo, prazoMaximoDias: number, hoje: Date): Falha | null {
  if (Number.isNaN(p.inicio.getTime()) || Number.isNaN(p.fim.getTime())) return falha("DATA_INVALIDA");
  if (p.inicio.getTime() < hoje.getTime()) return falha("DATA_PASSADA");
  if (p.fim.getTime() < p.inicio.getTime()) return falha("FIM_ANTES_INICIO");
  const dias = duracaoEmDias(p);
  if (dias > prazoMaximoDias) {
    return falha("PRAZO_EXCEDIDO", `O prazo máximo deste equipamento é de ${prazoMaximoDias} dias (você escolheu ${dias}).`);
  }
  return null;
}
