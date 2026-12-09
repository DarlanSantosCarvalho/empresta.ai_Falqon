"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { avisoSchema } from "@/lib/validacao";
import { marcarAviso, marcarTodosAvisosComoLidos } from "@/server/services/avisos";
import { executarAction } from "./resultado";

export async function marcarAvisoAction(entrada: unknown) {
  const r = await executarAction({ schema: avisoSchema, entrada }, (u, d) => marcarAviso(u.id, d.id, d.lida).then(() => null));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function marcarTodosAvisosAction() {
  const r = await executarAction({ schema: z.undefined(), entrada: undefined }, (u) => marcarTodosAvisosComoLidos(u.id).then(() => null));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}
