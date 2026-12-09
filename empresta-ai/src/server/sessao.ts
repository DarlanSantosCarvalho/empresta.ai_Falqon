import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Papel } from "@/generated/prisma/enums";

export type Usuario = { id: string; nome: string; email: string; papel: Papel };

/** Usuário da sessão ou null (para Server Actions). */
export async function usuarioAtual(): Promise<Usuario | null> {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || !u.email) return null;
  return { id: u.id, nome: u.name ?? u.email, email: u.email, papel: u.papel };
}

/** Para páginas: redireciona ao login se não houver sessão. */
export async function getUsuario(): Promise<Usuario> {
  const u = await usuarioAtual();
  if (!u) redirect("/login");
  return u;
}

export async function exigirGestor(): Promise<Usuario> {
  const u = await getUsuario();
  if (u.papel !== "GESTOR") redirect("/catalogo?acesso=negado");
  return u;
}
