import { somarDias } from "./datas";
import { falha, type Falha } from "./erros";
import { periodosSobrepoem, validarPeriodo } from "./periodo";
import { LIMITE_EMPRESTIMOS_ATIVOS, STATUS_ATIVOS, type Periodo, type StatusEmprestimo } from "./tipos";

export type EmprestimoNoPeriodo = Periodo & { status: StatusEmprestimo };

/** R3 — unidades operacionais menos empréstimos sobrepostos (nunca negativo). */
export function capacidadeNoPeriodo(unidadesOperacionais: number, emprestimosSobrepostos: number): number {
  return Math.max(0, unidadesOperacionais - emprestimosSobrepostos);
}

/** Quantos empréstimos ativos (SOLICITADO, APROVADO, RETIRADO) se sobrepõem ao período. */
export function contarSobrepostos(emprestimos: EmprestimoNoPeriodo[], periodo: Periodo): number {
  return emprestimos.filter((e) => STATUS_ATIVOS.includes(e.status) && periodosSobrepoem(e, periodo)).length;
}

export function livresNoPeriodo(unidadesOperacionais: number, emprestimos: EmprestimoNoPeriodo[], periodo: Periodo): number {
  return capacidadeNoPeriodo(unidadesOperacionais, contarSobrepostos(emprestimos, periodo));
}

export type DiaDisponibilidade = { dia: Date; livres: number };

/** Disponibilidade dia a dia (calendário de 60 dias). */
export function disponibilidadePorDia(
  unidadesOperacionais: number,
  emprestimos: EmprestimoNoPeriodo[],
  inicio: Date,
  dias = 60,
): DiaDisponibilidade[] {
  return Array.from({ length: dias }, (_, i) => {
    const dia = somarDias(inicio, i);
    return { dia, livres: livresNoPeriodo(unidadesOperacionais, emprestimos, { inicio: dia, fim: dia }) };
  });
}

/** R2 — no máximo 3 empréstimos ativos por colaborador. */
export function verificarLimite(ativosDoUsuario: number): Falha | null {
  return ativosDoUsuario >= LIMITE_EMPRESTIMOS_ATIVOS ? falha("LIMITE_ATINGIDO") : null;
}

/** R1 + R2 + R3 juntas: usada pelo formulário (validação ao vivo) e pelo service. */
export function validarPedido(args: {
  periodo: Periodo;
  prazoMaximoDias: number;
  hoje: Date;
  ativosDoUsuario: number;
  unidadesOperacionais: number;
  emprestimosDoEquipamento: EmprestimoNoPeriodo[];
}): Falha | null {
  return (
    validarPeriodo(args.periodo, args.prazoMaximoDias, args.hoje) ??
    verificarLimite(args.ativosDoUsuario) ??
    (livresNoPeriodo(args.unidadesOperacionais, args.emprestimosDoEquipamento, args.periodo) <= 0 ? falha("SEM_DISPONIBILIDADE") : null)
  );
}
