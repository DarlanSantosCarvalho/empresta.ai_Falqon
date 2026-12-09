import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { LinhaDoTempo } from "@/components/comum/linha-do-tempo";
import { BotaoCancelarPedido } from "@/components/emprestimos/botao-cancelar";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { ResultadoChecklists } from "@/components/emprestimos/resultado-checklists";
import { Button } from "@/components/ui/button";
import { duracaoEmDias, formatarDataHora, hoje as hojeNoFuso, podeRetirar, statusVisual } from "@/lib/domain";
import { detalheEmprestimo } from "@/server/consultas/emprestimos";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Empréstimo" };

export default async function EmprestimoPage(props: PageProps<"/emprestimos/[id]">) {
  const usuario = await getUsuario();
  const { id } = await props.params;
  const loan = await detalheEmprestimo(id);
  const gestor = usuario.papel === "GESTOR";
  if (!loan || (loan.userId !== usuario.id && !gestor)) notFound();
  const hoje = hojeNoFuso();
  const visual = statusVisual(loan, hoje);
  const dias = duracaoEmDias({ inicio: loan.dataInicio, fim: loan.dataFim });
  const meu = loan.userId === usuario.id;

  const dados: [string, React.ReactNode][] = [
    ["Período", <span key="p" className="num">{periodoTexto(loan.dataInicio, loan.dataFim)} ({dias} {dias === 1 ? "dia" : "dias"})</span>],
    ["Unidade", loan.unit ? <span key="u" className="font-mono">{loan.unit.patrimonio}</span> : "Atribuída na aprovação"],
    ["Solicitante", `${loan.user.nome} · ${loan.user.departamento}`],
    ["Finalidade", loan.finalidade || "—"],
  ];
  if (loan.aprovadoEm) dados.push(["Aprovado em", `${formatarDataHora(loan.aprovadoEm)}${loan.aprovadoPor ? ` por ${loan.aprovadoPor.nome}` : ""}`]);
  if (loan.termoAceitoEm) dados.push(["Termo aceito em", formatarDataHora(loan.termoAceitoEm)]);
  if (loan.devolvidoEm) dados.push(["Devolvido em", formatarDataHora(loan.devolvidoEm)]);
  if (loan.motivoRecusa) dados.push(["Motivo da recusa", loan.motivoRecusa]);

  return (
    <>
      <Link href={gestor && !meu ? "/gestor/solicitacoes" : "/emprestimos"} className="mb-6 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> {gestor && !meu ? "Solicitações" : "Meus empréstimos"}
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <EquipamentoImagem url={loan.equipment.imagemUrl} alt="" categoria={loan.equipment.category.slug} className="size-20 shrink-0 rounded-xl border [&_svg]:size-9" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={visual} />
            {loan.possuiOcorrencia && <span className="inline-flex h-6 items-center rounded-full bg-status-requested px-2.5 text-xs font-medium text-status-requested-fg">Com ocorrência</span>}
          </div>
          <h1 className="mt-2 text-[28px] leading-9 font-semibold tracking-tight">
            <Link href={`/catalogo/${loan.equipment.id}`} className="rounded-sm hover:underline">
              {loan.equipment.nome}
            </Link>
          </h1>
          {loan.possuiOcorrencia && <p className="mt-1 text-sm text-status-requested-fg">Devolução com ocorrência: a unidade foi enviada para manutenção.</p>}
        </div>
        <div className="flex gap-2">
          {meu && (loan.status === "SOLICITADO" || loan.status === "APROVADO") && <BotaoCancelarPedido loanId={loan.id} equipamento={loan.equipment.nome} />}
          {gestor && podeRetirar(loan, hoje) && (
            <Button className="h-11" render={<Link href={`/gestor/emprestimos/${loan.id}/retirada`} />} nativeButton={false}>
              Registrar retirada
            </Button>
          )}
          {gestor && loan.status === "RETIRADO" && (
            <Button className="h-11" render={<Link href={`/gestor/emprestimos/${loan.id}/devolucao`} />} nativeButton={false}>
              Registrar devolução
            </Button>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="t-dados" className="rounded-xl border bg-card">
            <h2 id="t-dados" className="border-b px-5 py-4 text-base font-semibold">
              Dados do empréstimo
            </h2>
            <dl className="divide-y">
              {dados.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:justify-between sm:gap-6">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="text-sm font-medium sm:text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="t-check">
            <h2 id="t-check" className="mb-3 text-base font-semibold">
              Checklists de conferência
            </h2>
            {loan.checks.length ? (
              <ResultadoChecklists checks={loan.checks} />
            ) : (
              <p className="rounded-xl border border-dashed px-5 py-6 text-sm text-muted-foreground">A conferência é registrada pela TI no momento da retirada.</p>
            )}
          </section>
        </div>
        <section aria-labelledby="t-hist" className="self-start rounded-xl border bg-card p-5">
          <h2 id="t-hist" className="mb-4 text-base font-semibold">
            Histórico
          </h2>
          <LinhaDoTempo eventos={loan.events} />
        </section>
      </div>
    </>
  );
}
