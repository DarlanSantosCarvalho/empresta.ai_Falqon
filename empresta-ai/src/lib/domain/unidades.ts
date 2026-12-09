import { periodosSobrepoem } from "./periodo";
import { STATUS_COM_UNIDADE, STATUS_OPERACIONAIS, type Periodo, type StatusEmprestimo, type StatusUnidade } from "./tipos";

export type UnidadeBasica = { id: string; status: StatusUnidade };
export type ReservaDeUnidade = Periodo & { unitId: string | null; status: StatusEmprestimo };

/** Unidade operacional sem nenhum empréstimo APROVADO/RETIRADO sobreposto ao período. */
export function unidadeLivre(unidade: UnidadeBasica, reservas: ReservaDeUnidade[], periodo: Periodo): boolean {
  if (!STATUS_OPERACIONAIS.includes(unidade.status)) return false;
  return !reservas.some((r) => r.unitId === unidade.id && STATUS_COM_UNIDADE.includes(r.status) && periodosSobrepoem(r, periodo));
}

export function unidadesLivres<U extends UnidadeBasica>(unidades: U[], reservas: ReservaDeUnidade[], periodo: Periodo): U[] {
  return unidades.filter((u) => unidadeLivre(u, reservas, periodo));
}

/** R5 — sugere a primeira unidade livre (na ordem recebida). */
export function escolherUnidadeLivre<U extends UnidadeBasica>(unidades: U[], reservas: ReservaDeUnidade[], periodo: Periodo): U | null {
  return unidadesLivres(unidades, reservas, periodo)[0] ?? null;
}
