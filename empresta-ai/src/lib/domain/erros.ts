export type CodigoErro =
  | "DATA_INVALIDA"
  | "DATA_PASSADA"
  | "FIM_ANTES_INICIO"
  | "PRAZO_EXCEDIDO"
  | "LIMITE_ATINGIDO"
  | "SEM_DISPONIBILIDADE"
  | "TRANSICAO_INVALIDA"
  | "RETIRADA_ANTECIPADA"
  | "TERMO_NAO_ACEITO"
  | "CHECKLIST_INCOMPLETO"
  | "OBSERVACAO_OBRIGATORIA"
  | "MOTIVO_OBRIGATORIO"
  | "UNIDADE_INDISPONIVEL"
  | "SEM_UNIDADE_LIVRE"
  | "JA_NA_FILA"
  | "LEMBRETE_JA_ENVIADO"
  | "EQUIPAMENTO_INATIVO"
  | "PATRIMONIO_DUPLICADO"
  | "UNIDADE_COM_RESERVA"
  | "NAO_ENCONTRADO"
  | "NAO_AUTORIZADO"
  | "DADOS_INVALIDOS";

/** Mensagens em pt-BR, num único lugar. */
export const MENSAGENS: Record<CodigoErro, string> = {
  DATA_INVALIDA: "Informe datas válidas.",
  DATA_PASSADA: "A data de início não pode ser anterior a hoje.",
  FIM_ANTES_INICIO: "A data de devolução deve ser igual ou posterior à de início.",
  PRAZO_EXCEDIDO: "O período passa do prazo máximo deste equipamento.",
  LIMITE_ATINGIDO: "Você já tem 3 empréstimos ativos. Conclua ou cancele um antes de pedir outro.",
  SEM_DISPONIBILIDADE: "Não há unidades livres nesse período. Escolha outras datas ou entre na lista de espera.",
  TRANSICAO_INVALIDA: "Essa ação não é permitida no status atual do empréstimo.",
  RETIRADA_ANTECIPADA: "A retirada só pode ser registrada a partir da data de início.",
  TERMO_NAO_ACEITO: "É preciso aceitar o termo de responsabilidade.",
  CHECKLIST_INCOMPLETO: "Responda todos os itens do checklist.",
  OBSERVACAO_OBRIGATORIA: "Descreva o problema em cada item não conforme.",
  MOTIVO_OBRIGATORIO: "Informe o motivo da recusa.",
  UNIDADE_INDISPONIVEL: "A unidade escolhida já está reservada nesse período ou não está operacional.",
  SEM_UNIDADE_LIVRE: "Nenhuma unidade está livre nesse período.",
  JA_NA_FILA: "Você já está na lista de espera deste equipamento.",
  LEMBRETE_JA_ENVIADO: "Um lembrete já foi enviado hoje para este empréstimo.",
  EQUIPAMENTO_INATIVO: "Este equipamento não está disponível para empréstimo.",
  PATRIMONIO_DUPLICADO: "Já existe uma unidade com esse patrimônio.",
  UNIDADE_COM_RESERVA: "A unidade tem empréstimos aprovados ou em andamento.",
  NAO_ENCONTRADO: "Registro não encontrado.",
  NAO_AUTORIZADO: "Você não tem permissão para esta ação.",
  DADOS_INVALIDOS: "Dados inválidos. Revise o formulário.",
};

export type Falha = { codigo: CodigoErro; mensagem: string };

export function falha(codigo: CodigoErro, mensagem?: string): Falha {
  return { codigo, mensagem: mensagem ?? MENSAGENS[codigo] };
}

/** Erro lançado pelos services e convertido em `{ ok: false }` pelas actions. */
export class ErroDominio extends Error {
  readonly codigo: CodigoErro;
  constructor(codigo: CodigoErro, mensagem?: string) {
    super(mensagem ?? MENSAGENS[codigo]);
    this.codigo = codigo;
    this.name = "ErroDominio";
  }
  static de(f: Falha) {
    return new ErroDominio(f.codigo, f.mensagem);
  }
}
