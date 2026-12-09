import { z } from "zod";
import { ErroDominio, MENSAGENS } from "@/lib/domain";
import { usuarioAtual, type Usuario } from "@/server/sessao";

export type Resultado<T = null> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Esqueleto de toda Server Action: auth (e papel) → Zod → service.
 * Nunca lança para a UI: erros viram `{ ok: false, error }`.
 */
export async function executarAction<S extends z.ZodType, T>(
  opcoes: { papel?: "GESTOR"; schema: S; entrada: unknown },
  fn: (usuario: Usuario, dados: z.infer<S>) => Promise<T>,
): Promise<Resultado<T>> {
  try {
    const usuario = await usuarioAtual();
    if (!usuario) return { ok: false, error: "Sua sessão expirou. Entre novamente." };
    if (opcoes.papel === "GESTOR" && usuario.papel !== "GESTOR") return { ok: false, error: MENSAGENS.NAO_AUTORIZADO };
    const parsed = opcoes.schema.safeParse(opcoes.entrada);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? MENSAGENS.DADOS_INVALIDOS };
    return { ok: true, data: await fn(usuario, parsed.data) };
  } catch (e) {
    if (e instanceof ErroDominio) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
  }
}
