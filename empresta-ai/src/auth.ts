import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/server/db";
import type { Papel } from "@/generated/prisma/enums";

declare module "next-auth" {
  interface Session {
    user: { id: string; papel: Papel } & DefaultSession["user"];
  }
  interface User {
    papel: Papel;
  }
}

const credenciais = z.object({
  email: z.email(),
  senha: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: { label: "E-mail" }, senha: { label: "Senha", type: "password" } },
      async authorize(raw) {
        const parsed = credenciais.safeParse(raw);
        if (!parsed.success) return null;
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        if (!user) return null;
        const ok = await bcrypt.compare(parsed.data.senha, user.senhaHash);
        if (!ok) return null;
        return { id: user.id, name: user.nome, email: user.email, papel: user.papel };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.papel = user.papel;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.papel = (token.papel as Papel | undefined) ?? "COLABORADOR";
      return session;
    },
  },
});
