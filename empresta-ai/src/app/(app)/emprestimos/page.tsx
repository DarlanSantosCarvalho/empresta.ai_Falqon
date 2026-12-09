import type { Metadata } from "next";
import Link from "next/link";
import { History, PackageOpen } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { CardEmprestimo } from "@/components/emprestimos/card-emprestimo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { estaAtrasado, hoje as hojeNoFuso } from "@/lib/domain";
import { meusEmprestimos } from "@/server/consultas/emprestimos";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Meus empréstimos" };

export default async function EmprestimosPage(props: PageProps<"/emprestimos">) {
  const usuario = await getUsuario();
  const sp = await props.searchParams;
  const aba = sp.aba === "historico" ? "historico" : "ativos";
  const { ativos, historico } = await meusEmprestimos(usuario.id);
  const hoje = hojeNoFuso();
  // Atrasados primeiro
  const ativosOrdenados = [...ativos].sort((a, b) => Number(estaAtrasado(b, hoje)) - Number(estaAtrasado(a, hoje)));
  const lista = aba === "ativos" ? ativosOrdenados : historico;

  const abas = [
    { id: "ativos", rotulo: "Ativos", n: ativos.length, href: "/emprestimos" },
    { id: "historico", rotulo: "Histórico", n: historico.length, href: "/emprestimos?aba=historico" },
  ];

  return (
    <>
      <CabecalhoPagina
        titulo="Meus empréstimos"
        descricao="Acompanhe solicitações, prazos de devolução e histórico."
        acoes={
          <nav aria-label="Abas" className="flex w-full rounded-lg border bg-surface-low p-1 sm:w-auto">
            {abas.map((a) => (
              <Link
                key={a.id}
                href={a.href}
                replace
                aria-current={aba === a.id ? "page" : undefined}
                className={cn(
                  "num flex h-10 flex-1 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors sm:flex-none",
                  aba === a.id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {a.rotulo} ({a.n})
              </Link>
            ))}
          </nav>
        }
      />
      {lista.length === 0 ? (
        aba === "ativos" ? (
          <EstadoVazio
            icone={PackageOpen}
            titulo="Nenhum empréstimo ativo"
            descricao="Quando você solicitar um equipamento, ele aparece aqui com o prazo de devolução."
            acao={
              <Button render={<Link href="/catalogo" />} nativeButton={false}>
                Explorar catálogo
              </Button>
            }
          />
        ) : (
          <EstadoVazio icone={History} titulo="Sem histórico ainda" descricao="Empréstimos devolvidos, recusados ou cancelados aparecem aqui." />
        )
      ) : (
        <ul className="grid gap-4 border-t pt-6 md:grid-cols-2">
          {lista.map((l) => (
            <li key={l.id}>
              <CardEmprestimo loan={l} hoje={hoje} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
