import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ClipboardList, Gauge, Inbox, TriangleAlert, Wrench } from "lucide-react";
import { Avatar } from "@/components/gestor/avatar";
import { BotaoAprovar, BotaoRecusar } from "@/components/gestor/acoes-pedido";
import { BotaoNotificar } from "@/components/gestor/botao-notificar";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { diasDeAtraso } from "@/lib/domain";
import { painelGestor } from "@/server/consultas/gestor";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Painel" };

const DIAS_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function Kpi({ rotulo, valor, icone: Icone, destaque, href }: { rotulo: string; valor: string; icone: typeof Inbox; destaque?: "alerta" | "primario"; href?: string }) {
  const conteudo = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className={cn("text-xs font-medium sm:text-sm", destaque === "alerta" ? "text-status-overdue-fg" : "text-muted-foreground")}>{rotulo}</span>
        <Icone className={cn("size-4 shrink-0", destaque === "alerta" ? "text-status-overdue-fg" : "text-muted-foreground")} aria-hidden />
      </div>
      <p className={cn("num mt-3 text-3xl font-semibold", destaque === "alerta" && "text-status-overdue-fg", destaque === "primario" && "text-primary")}>{valor}</p>
    </>
  );
  const classe = cn("block rounded-xl border bg-card p-4 transition-colors", destaque === "alerta" && "border-status-overdue-fg/30 bg-status-overdue/50", href && "hover:border-outline/60");
  return href ? (
    <Link href={href} className={classe}>
      {conteudo}
    </Link>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}

function Lista({ titulo, icone: Icone, n, tom, vazio, children }: { titulo: string; icone: typeof Inbox; n: number; tom?: "alerta"; vazio: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`t-${titulo}`} className={cn("overflow-hidden rounded-xl border bg-card", tom === "alerta" && n > 0 && "border-status-overdue-fg/30")}>
      <header className={cn("flex items-center gap-2 border-b bg-surface-low px-4 py-3", tom === "alerta" && n > 0 && "bg-status-overdue/50")}>
        <Icone className={cn("size-4", tom === "alerta" && n > 0 ? "text-status-overdue-fg" : "text-muted-foreground")} aria-hidden />
        <h2 id={`t-${titulo}`} className="flex-1 text-base font-semibold">
          {titulo}
        </h2>
        <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{n}</span>
      </header>
      {n === 0 ? <p className="px-4 py-6 text-sm text-muted-foreground">{vazio}</p> : <ul className="divide-y">{children}</ul>}
    </section>
  );
}

function Linha({ nome, detalhe, extra, acoes }: { nome: string; detalhe: ReactNode; extra?: ReactNode; acoes: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar nome={nome} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {nome}
            {extra}
          </p>
          <p className="truncate text-xs text-muted-foreground">{detalhe}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{acoes}</div>
    </li>
  );
}

export default async function PainelPage() {
  const usuario = await exigirGestor();
  const p = await painelGestor();
  const data = `${DIAS_SEMANA[p.hoje.getUTCDay()]}, ${p.hoje.getUTCDate()} de ${MESES[p.hoje.getUTCMonth()]} de ${p.hoje.getUTCFullYear()}`;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
        <div>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight lg:text-[36px] lg:leading-[44px]">Olá, {usuario.nome.split(" ")[0]}</h1>
          <p className="num mt-1 text-sm text-muted-foreground lg:text-base">{data} · Operação de TI</p>
        </div>
        <Button variant="outline" className="h-11" render={<Link href="/gestor/solicitacoes" />} nativeButton={false}>
          <Inbox aria-hidden /> Ver solicitações
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6 xl:gap-4">
        <Kpi rotulo="Pedidos pendentes" valor={String(p.pendentes.length)} icone={ClipboardList} href="/gestor/solicitacoes?status=SOLICITADO" />
        <Kpi rotulo="Retiradas hoje" valor={String(p.paraRetirar.length)} icone={ArrowUpFromLine} href="/gestor/movimentacoes" />
        <Kpi rotulo="Devoluções hoje" valor={String(p.paraDevolver.length)} icone={ArrowDownToLine} href="/gestor/movimentacoes" />
        <Kpi rotulo="Atrasados" valor={String(p.atrasados.length)} icone={TriangleAlert} destaque={p.atrasados.length ? "alerta" : undefined} href="/gestor/movimentacoes?filtro=atrasados" />
        <Kpi rotulo="Em manutenção" valor={String(p.manutencao)} icone={Wrench} href="/gestor/inventario" />
        <Kpi rotulo="Taxa de uso do acervo" valor={`${p.taxaUso}%`} icone={Gauge} destaque="primario" />
      </div>

      <h2 className="mt-8 mb-4 text-lg font-semibold">Hoje</h2>
      <div className="grid gap-4 xl:grid-cols-2 xl:gap-6">
        <Lista titulo="Para retirar" icone={ArrowUpFromLine} n={p.paraRetirar.length} vazio="Nenhuma retirada prevista para hoje.">
          {p.paraRetirar.map((l) => (
            <Linha
              key={l.id}
              nome={l.user.nome}
              detalhe={
                <>
                  {l.equipment.nome} <span className="font-mono">{l.unit?.patrimonio}</span>
                </>
              }
              acoes={
                <Button className="h-10" render={<Link href={`/gestor/emprestimos/${l.id}/retirada`} />} nativeButton={false}>
                  Registrar retirada
                </Button>
              }
            />
          ))}
        </Lista>
        <Lista titulo="Para devolver" icone={ArrowDownToLine} n={p.paraDevolver.length} vazio="Nenhuma devolução prevista para hoje.">
          {p.paraDevolver.map((l) => (
            <Linha
              key={l.id}
              nome={l.user.nome}
              detalhe={
                <>
                  {l.equipment.nome} <span className="font-mono">{l.unit?.patrimonio}</span>
                </>
              }
              acoes={
                <Button variant="outline" className="h-10 text-primary" render={<Link href={`/gestor/emprestimos/${l.id}/devolucao`} />} nativeButton={false}>
                  Registrar devolução
                </Button>
              }
            />
          ))}
        </Lista>
        <Lista titulo="Atrasados" icone={TriangleAlert} n={p.atrasados.length} tom="alerta" vazio="Nenhum empréstimo atrasado.">
          {p.atrasados.map((l) => {
            const dias = diasDeAtraso(l, p.hoje);
            return (
              <Linha
                key={l.id}
                nome={l.user.nome}
                extra={
                  <span className="num rounded-full bg-status-overdue px-2 py-0.5 text-xs font-medium text-status-overdue-fg">
                    {dias} {dias === 1 ? "dia" : "dias"} de atraso
                  </span>
                }
                detalhe={
                  <>
                    {l.equipment.nome} <span className="font-mono">{l.unit?.patrimonio}</span>
                  </>
                }
                acoes={
                  <>
                    <BotaoNotificar loanId={l.id} enviadoHoje={l.lembreteHoje} />
                    <Button variant="outline" className="h-10" render={<Link href={`/gestor/emprestimos/${l.id}/devolucao`} />} nativeButton={false}>
                      Devolução
                    </Button>
                  </>
                }
              />
            );
          })}
        </Lista>
        <Lista titulo="Pedidos pendentes" icone={ClipboardList} n={p.pendentes.length} vazio="Nenhum pedido aguardando análise.">
          {p.pendentes.map((l) => (
            <Linha
              key={l.id}
              nome={l.user.nome}
              detalhe={
                <span className="num">
                  {l.equipment.nome} · {periodoTexto(l.dataInicio, l.dataFim)}
                </span>
              }
              acoes={
                <>
                  <BotaoRecusar loanId={l.id} colaborador={l.user.nome} />
                  <BotaoAprovar loanId={l.id} />
                </>
              }
            />
          ))}
        </Lista>
      </div>
    </>
  );
}
