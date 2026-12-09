"use server";

import { revalidatePath } from "next/cache";
import { baixaSchema, equipamentoSchema, manutencaoSchema, unidadeSchema } from "@/lib/validacao";
import { concluirManutencao, darBaixa, salvarEquipamento, salvarUnidade } from "@/server/services/inventario";
import { executarAction } from "./resultado";

function revalidar() {
  revalidatePath("/", "layout");
}

export async function salvarEquipamentoAction(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: equipamentoSchema, entrada }, async (_u, d) => {
    const { id, ...dados } = d;
    const e = await salvarEquipamento(id ?? null, dados);
    return { id: e.id };
  });
  if (r.ok) revalidar();
  return r;
}

export async function salvarUnidadeAction(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: unidadeSchema, entrada }, async (u, d) => {
    const { id, equipmentId, ...dados } = d;
    const unidade = await salvarUnidade(u.id, equipmentId, id ?? null, dados);
    return { id: unidade.id };
  });
  if (r.ok) revalidar();
  return r;
}

export async function concluirManutencaoAction(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: manutencaoSchema, entrada }, (u, d) => concluirManutencao(u.id, d.id, d.observacao ?? undefined).then(() => null));
  if (r.ok) revalidar();
  return r;
}

export async function darBaixaAction(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: baixaSchema, entrada }, (u, d) => darBaixa(u.id, d.id, d.motivo).then(() => null));
  if (r.ok) revalidar();
  return r;
}
