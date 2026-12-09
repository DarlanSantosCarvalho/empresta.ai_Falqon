import { z } from "zod";
import { parseDia } from "@/lib/domain/datas";

const id = z.string().min(1, "Registro inválido.");
const dia = (rotulo: string) =>
  z
    .string({ error: `Informe a ${rotulo}.` })
    .refine((v) => parseDia(v) !== null, `Informe uma ${rotulo} válida.`)
    .transform((v) => parseDia(v) as Date);

export const pedidoSchema = z.object({
  equipmentId: id,
  inicio: dia("data de retirada"),
  fim: dia("data de devolução"),
  finalidade: z.string().max(300, "Use no máximo 300 caracteres.").optional().nullable(),
});

export const idSchema = z.object({ id });

export const aprovarSchema = z.object({ loanId: id, unitId: z.string().optional().nullable() });

export const recusarSchema = z.object({
  loanId: id,
  motivo: z.string().trim().min(3, "Informe o motivo da recusa.").max(300, "Use no máximo 300 caracteres."),
});

const resposta = z.object({
  itemId: id,
  conforme: z.boolean().nullable(),
  observacao: z.string().max(500).optional().nullable(),
});

export const retiradaSchema = z.object({ loanId: id, respostas: z.array(resposta), termoAceito: z.boolean() });
export const devolucaoSchema = z.object({ loanId: id, respostas: z.array(resposta) });

export const avisoSchema = z.object({ id, lida: z.boolean() });

export const equipamentoSchema = z.object({
  id: z.string().optional().nullable(),
  categoryId: id,
  nome: z.string().trim().min(2, "Informe o nome do equipamento.").max(120),
  marca: z.string().trim().min(1, "Informe a marca.").max(60),
  descricao: z.string().trim().max(500).default(""),
  especificacoes: z.record(z.string(), z.string()).default({}),
  imagemUrl: z.union([z.url("Informe uma URL válida (https://…)."), z.literal("")]).optional().nullable(),
  prazoMaximoDias: z.coerce.number().int("Use um número inteiro de dias.").min(1, "O prazo mínimo é 1 dia.").max(365, "O prazo máximo é 365 dias."),
  ativo: z.boolean().default(true),
});

export const unidadeSchema = z.object({
  id: z.string().optional().nullable(),
  equipmentId: id,
  patrimonio: z.string().trim().regex(/^PAT-\d{5}$/i, "Use o formato PAT-00000."),
  numeroSerie: z.string().trim().min(3, "Informe o número de série.").max(60),
  conservacao: z.enum(["Novo", "Bom", "Regular", "Ruim"], { error: "Escolha a conservação." }),
  observacoes: z.string().max(300).optional().nullable(),
});

export const manutencaoSchema = z.object({ id, observacao: z.string().max(300).optional().nullable() });
export const baixaSchema = z.object({ id, motivo: z.string().trim().min(3, "Informe o motivo da baixa.").max(300) });
