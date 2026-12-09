"use server";

import { revalidatePath } from "next/cache";
import { idSchema } from "@/lib/validacao";
import { entrarNaFila, sairDaFila } from "@/server/services/fila";
import { executarAction } from "./resultado";

export async function entrarNaFilaAction(entrada: unknown) {
  const r = await executarAction({ schema: idSchema, entrada }, (u, d) => entrarNaFila(u.id, d.id).then((e) => ({ id: e.id })));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function sairDaFilaAction(entrada: unknown) {
  const r = await executarAction({ schema: idSchema, entrada }, (u, d) => sairDaFila(u.id, d.id).then(() => null));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}
