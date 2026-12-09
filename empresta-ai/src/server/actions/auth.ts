"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export type EstadoLogin = { erro?: string; email?: string };

export async function entrar(_prev: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha.", email };
  const destino = String(form.get("de") ?? "");
  try {
    await signIn("credentials", {
      email,
      senha,
      redirectTo: destino.startsWith("/") && !destino.startsWith("//") ? destino : "/",
    });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { erro: "E-mail ou senha incorretos.", email };
    throw e; // redirect do Next
  }
}

export async function sair() {
  await signOut({ redirectTo: "/login" });
}
