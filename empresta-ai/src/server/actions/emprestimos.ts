"use server";

import { revalidatePath } from "next/cache";
import { aprovarSchema, devolucaoSchema, idSchema, pedidoSchema, recusarSchema, retiradaSchema } from "@/lib/validacao";
import * as svc from "@/server/services/emprestimos";
import { executarAction } from "./resultado";

function revalidar() {
  revalidatePath("/", "layout");
}

export async function solicitarEmprestimo(entrada: unknown) {
  const r = await executarAction({ schema: pedidoSchema, entrada }, async (u, d) => {
    const loan = await svc.criarPedido(u.id, { equipmentId: d.equipmentId, inicio: d.inicio, fim: d.fim, finalidade: d.finalidade });
    return { id: loan.id };
  });
  if (r.ok) revalidar();
  return r;
}

export async function cancelarEmprestimo(entrada: unknown) {
  const r = await executarAction({ schema: idSchema, entrada }, (u, d) => svc.cancelarPedido(u.id, d.id).then(() => null));
  if (r.ok) revalidar();
  return r;
}

export async function aprovarEmprestimo(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: aprovarSchema, entrada }, (u, d) => svc.aprovarPedido(u.id, d.loanId, d.unitId));
  if (r.ok) revalidar();
  return r;
}

export async function recusarEmprestimo(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: recusarSchema, entrada }, (u, d) => svc.recusarPedido(u.id, d.loanId, d.motivo).then(() => null));
  if (r.ok) revalidar();
  return r;
}

export async function unidadesParaAprovacao(entrada: unknown) {
  return executarAction({ papel: "GESTOR", schema: idSchema, entrada }, (_u, d) => svc.unidadesParaAprovacao(d.id));
}

export async function registrarRetirada(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: retiradaSchema, entrada }, (u, d) =>
    svc.registrarRetirada(u.id, d.loanId, d.respostas, d.termoAceito).then(() => null),
  );
  if (r.ok) revalidar();
  return r;
}

export async function registrarDevolucao(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: devolucaoSchema, entrada }, (u, d) => svc.registrarDevolucao(u.id, d.loanId, d.respostas));
  if (r.ok) revalidar();
  return r;
}

export async function notificarAtraso(entrada: unknown) {
  const r = await executarAction({ papel: "GESTOR", schema: idSchema, entrada }, (u, d) => svc.enviarLembreteAtraso(u.id, d.id).then(() => null));
  if (r.ok) revalidar();
  return r;
}
