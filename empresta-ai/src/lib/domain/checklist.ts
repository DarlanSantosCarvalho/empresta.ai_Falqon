import { falha, type Falha } from "./erros";

export type RespostaChecklist = { texto: string; conforme: boolean | null; observacao?: string | null };

export type ResultadoChecklist = {
  completo: boolean;
  respondidos: number;
  total: number;
  naoConformidades: number;
  semObservacao: number;
  statusUnidade: "DISPONIVEL" | "MANUTENCAO";
  falha: Falha | null;
};

/**
 * R8 — cada item precisa de resposta explícita (nada pré-marcado);
 * não conforme exige observação; qualquer não conformidade manda a unidade para manutenção.
 */
export function resultadoChecklist(respostas: RespostaChecklist[]): ResultadoChecklist {
  const total = respostas.length;
  const respondidos = respostas.filter((r) => r.conforme !== null).length;
  const naoConformes = respostas.filter((r) => r.conforme === false);
  const semObservacao = naoConformes.filter((r) => !r.observacao?.trim()).length;
  const completo = total > 0 && respondidos === total && semObservacao === 0;

  let f: Falha | null = null;
  if (total === 0 || respondidos < total) f = falha("CHECKLIST_INCOMPLETO");
  else if (semObservacao > 0) f = falha("OBSERVACAO_OBRIGATORIA");

  return {
    completo,
    respondidos,
    total,
    naoConformidades: naoConformes.length,
    semObservacao,
    statusUnidade: naoConformes.length > 0 ? "MANUTENCAO" : "DISPONIVEL",
    falha: f,
  };
}
