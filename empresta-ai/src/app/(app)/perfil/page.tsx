import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { prisma } from "@/server/db";
import { getUsuario } from "@/server/sessao";
import { sair } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const sessao = await getUsuario();
  const usuario = await prisma.user.findUniqueOrThrow({ where: { id: sessao.id }, select: { nome: true, email: true, departamento: true, papel: true } });
  return (
    <>
      <CabecalhoPagina titulo="Perfil" descricao="Seus dados e preferências." />
      <div className="max-w-xl rounded-xl border bg-card">
        <dl className="divide-y">
          {[
            ["Nome", usuario.nome],
            ["E-mail", usuario.email],
            ["Departamento", usuario.departamento],
            ["Papel", usuario.papel === "GESTOR" ? "Gestor (TI)" : "Colaborador"],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:justify-between">
              <dt className="text-sm text-muted-foreground">{k}</dt>
              <dd className="text-sm font-medium">{v}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between px-5 py-4">
            <span className="text-sm text-muted-foreground">Tema</span>
            <ThemeToggle />
          </div>
        </dl>
      </div>
      <form action={sair} className="mt-6">
        <Button type="submit" variant="outline">
          <LogOut aria-hidden /> Sair
        </Button>
      </form>
    </>
  );
}
