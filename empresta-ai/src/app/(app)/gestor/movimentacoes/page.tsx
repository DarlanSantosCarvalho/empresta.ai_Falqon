import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/gestor/avatar";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { diferencaEmDias, formatarDiaCurto, podeRetirar, statusVisual } from "@/lib/domain";
import { listarMovimentacoes, type FiltroMovimentacao, type LoanGestor } from "@/server/consultas/gestor";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Retiradas e devoluções" };

const FILTROS: { v: FiltroMovimentacao; r: string }[] = [
  { v: "hoje", r: "Hoje" },
  { v: "semana", r: "Próximos 7 dias" },
  { v: "atrasados", r: "Atrasados" },
  { v: "todos", r: "Todos" },
];

function quando(dia: Date, hoje: Date, tipo: "retirar" | "devolver") {
  const d = diferencaEmDias(dia, hoje);
  if (d < 0) return tipo === "retirar" ? `Liberado desde ${formatarDiaCurto(dia)}` : `Venceu há ${-d} ${d === -1 ? "dia" : "dias"}`;
  if (d === 0) return "Hoje";
  if (d === 1) return "Amanhã";
  return formatarDiaCurto(dia);
}

function Secao({ titulo, icone: Icone, n, vazio, children }: { titulo: string; icone: typeof ArrowUpFromLine; n: number; vazio: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`t-${titulo}`} className="overflow-hidden rounded-xl border bg-card">
      <header className="flex items-center gap-2 border-b bg-surface-low px-4 py-3">
        <Icone className="size-4 text-muted-foreground" aria-hidden />
        <h2 id={`t-${titulo}`} className="flex-1 text-base font-semibold">
          {titulo}
        </h2>
        <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{n}</span>
      </header>
      {n === 0 ? <p className="px-4 py-6 text-sm text-muted-foreground">{vazio}</p> : <ul className="divide-y">{children}</ul>}
    </section>
  );
}

function Item({ l, hoje, tipo }: { l: LoanGestor; hoje: Date; tipo: "retirar" | "devolver" }) {
  const visual = statusVisual(l, hoje);
  const liberado = tipo === "devolver" || podeRetirar(l, hoje);
  return (
    <li className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar nome={l.user.nome} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {l.user.nome} <StatusBadge status={visual} />
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {l.equipment.nome} <span className="font-mono">{l.unit?.patrimonio}</span> · <span className="num">{periodoTexto(l.dataInicio, l.dataFim)}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span className={cn("num text-xs font-medium", visual === "ATRASADO" ? "text-status-overdue-fg" : "text-muted-foreground")}>
          {quando(tipo === "retirar" ? l.dataInicio : l.dataFim, hoje, tipo)}
        </span>
        {tipo === "retirar" ? (
          liberado ? (
            <Button className="h-10" render={<Link href={`/gestor/emprestimos/${l.id}/retirada`} />} nativeButton={false}>
              Registrar retirada
            </Button>
          ) : (
            <Button variant="outline" className="h-10" disabled>
              Aguardando data
            </Button>
          )
        ) : (
          <Button variant="outline" className="h-10 text-primary" render={<Link href={`/gestor/emprestimos/${l.id}/devolucao`} />} nativeButton={false}>
            Registrar devolução
          </Button>
        )}
      </div>
    </li>
  );
}

export default async function MovimentacoesPage(props: PageProps<"/gestor/movimentacoes">) {
  await exigirGestor();
  const sp = await props.searchParams;
  const filtro = (FILTROS.find((f) => f.v === sp.filtro)?.v ?? "hoje") as FiltroMovimentacao;
  const { hoje, retirar, devolver } = await listarMovimentacoes(filtro);

  return (
    <>
      <CabecalhoPagina titulo="Retiradas e devoluções" descricao="Empréstimos aprovados a retirar e retirados a devolver." />
      <nav aria-label="Filtrar por data" className="-mx-4 mb-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          {FILTROS.map((f) => (
            <li key={f.v} className="shrink-0">
              <Link
                href={f.v === "hoje" ? "/gestor/movimentacoes" : `/gestor/movimentacoes?filtro=${f.v}`}
                replace
                aria-current={filtro === f.v ? "true" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                  filtro === f.v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
                )}
              >
                {f.r}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="grid gap-6 xl:grid-cols-2">
        {filtro !== "atrasados" && (
          <Secao titulo="A retirar" icone={ArrowUpFromLine} n={retirar.length} vazio="Nenhuma retirada nesse período.">
            {retirar.map((l) => (
              <Item key={l.id} l={l} hoje={hoje} tipo="retirar" />
            ))}
          </Secao>
        )}
        <Secao titulo={filtro === "atrasados" ? "Devoluções atrasadas" : "A devolver"} icone={ArrowDownToLine} n={devolver.length} vazio={filtro === "atrasados" ? "Nenhum empréstimo atrasado." : "Nenhuma devolução nesse período."}>
          {devolver.map((l) => (
            <Item key={l.id} l={l} hoje={hoje} tipo="devolver" />
          ))}
        </Secao>
      </div>
    </>
  );
}
