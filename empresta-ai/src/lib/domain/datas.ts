/**
 * Datas sem hora. Um "dia" é representado por um Date à meia-noite UTC
 * (ex.: 2026-12-09T00:00:00.000Z). Assim a aritmética de dias não depende
 * do fuso do servidor. "Hoje" é calculado no fuso America/Bahia.
 */
export const FUSO = "America/Bahia";
const MS_DIA = 86_400_000;

const MESES = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

export function parseDia(valor: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return d;
}

export function diaISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Converte um instante qualquer no dia correspondente no fuso America/Bahia. */
export function diaNoFuso(instante: Date): Date {
  const s = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instante);
  return parseDia(s) as Date;
}

export function hoje(agora: Date = new Date()): Date {
  return diaNoFuso(agora);
}

export function somarDias(d: Date, dias: number): Date {
  return new Date(d.getTime() + dias * MS_DIA);
}

/** Diferença em dias de calendário: a − b. */
export function diferencaEmDias(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / MS_DIA);
}

export function formatarDia(d: Date): string {
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${dia} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatarDiaCurto(d: Date): string {
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${dia} ${MESES[d.getUTCMonth()]}`;
}

export function formatarDataHora(instante: Date): string {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    hour: "2-digit",
    minute: "2-digit",
  }).format(instante);
  return `${formatarDia(diaNoFuso(instante))}, ${partes}`;
}

export function nomeMes(d: Date): string {
  const nomes = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  return `${nomes[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
