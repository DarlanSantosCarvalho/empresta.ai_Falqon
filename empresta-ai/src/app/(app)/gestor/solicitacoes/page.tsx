import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { TabelaSolicitacoes, type LinhaSolicitacao } from "@/components/gestor/tabela-solicitacoes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { duracaoEmDias, formatarDataHora, hoje as hojeNoFuso, statusVisual } from "@/lib/domain";
import { listarSolicitacoes } from "@/server/consultas/gestor";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Solicitações" };

const FILTROS = [
  { v: "", r: "Todas" },
  { v: "SOLICITADO", r: "Solicitado" },
  { v: "APROVADO", r: "Aprovado" },
  { v: "RETIRADO", r: "Retirado" },
  { v: "ATRASADO", r: "Atrasado" },
  { v: "ENCERRADOS", r: "Encerrados" },
];

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function SolicitacoesPage(props: PageProps<"/gestor/solicitacoes">) {
  await exigirGestor();
  const sp = await props.searchParams;
  const status = texto(sp.status);
  const q = texto(sp.q);
  const loans = await listarSolicitacoes({ status, q });
  const hoje = hojeNoFuso();
  const href = (s: string) => {
    const p = new URLSearchParams();
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    const qs = p.toString();
    return qs ? `/gestor/solicitacoes?${qs}` : "/gestor/solicitacoes";
  };

  const linhas: LinhaSolicitacao[] = loans.map((l) => ({
    id: l.id,
    status: statusVisual(l, hoje),
    pendente: l.status === "SOLICITADO",
    colaborador: l.user.nome,
    departamento: l.user.departamento,
    equipamento: l.equipment.nome,
    periodo: periodoTexto(l.dataInicio, l.dataFim),
    dias: duracaoEmDias({ inicio: l.dataInicio, fim: l.dataFim }),
    prazoMaximo: l.equipment.prazoMaximoDias,
    solicitadoEm: formatarDataHora(l.criadoEm),
    finalidade: l.finalidade,
    patrimonio: l.unit?.patrimonio ?? null,
    motivoRecusa: l.motivoRecusa,
  }));

  return (
    <>
      <CabecalhoPagina titulo="Solicitações" descricao="Analise pedidos, atribua unidades livres e aprove ou recuse." />
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <nav aria-label="Filtrar por status" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {FILTROS.map((f) => (
              <li key={f.v || "todas"} className="shrink-0">
                <Link
                  href={href(f.v)}
                  replace
                  aria-current={status === f.v ? "true" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    status === f.v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
                  )}
                >
                  {f.r}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form role="search" className="w-full xl:w-80">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="busca-solic" className="sr-only">
            Buscar colaborador ou equipamento
          </label>
          <input
            id="busca-solic"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Colaborador ou equipamento…"
            className="h-11 w-full rounded-md border bg-card px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </form>
      </div>
      {linhas.length === 0 ? (
        <EstadoVazio
          icone={Inbox}
          titulo={status === "SOLICITADO" && !q ? "Nenhum pedido aguardando análise" : "Nenhuma solicitação encontrada"}
          descricao={q || status ? "Ajuste os filtros para ver outras solicitações." : "Os pedidos dos colaboradores aparecem aqui."}
          acao={
            q || status ? (
              <Button variant="outline" render={<Link href="/gestor/solicitacoes" />} nativeButton={false}>
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <TabelaSolicitacoes linhas={linhas} />
      )}
    </>
  );
}
