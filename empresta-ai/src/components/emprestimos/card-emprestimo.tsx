import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { BotaoCancelarPedido } from "./botao-cancelar";
import { cn } from "@/lib/utils";
import { diasDeAtraso, diferencaEmDias, duracaoEmDias, formatarDiaCurto, formatarDia, progressoDoPrazo, statusVisual } from "@/lib/domain";
import type { EmprestimoResumo } from "@/server/consultas/emprestimos";

export function BarraPrazo({ valor, tom, rotulo }: { valor: number; tom: "teal" | "vermelho" | "ambar"; rotulo: string }) {
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(valor * 100)} className="h-2 w-full overflow-hidden rounded-full bg-secondary">
      <div
        className={cn("h-full rounded-full transition-[width] duration-200", tom === "teal" && "bg-primary", tom === "vermelho" && "bg-status-overdue-fg", tom === "ambar" && "bg-status-requested-fg")}
        style={{ width: `${Math.round(valor * 100)}%` }}
      />
    </div>
  );
}

export function periodoTexto(inicio: Date, fim: Date) {
  return inicio.getUTCFullYear() === fim.getUTCFullYear() ? `${formatarDiaCurto(inicio)} – ${formatarDia(fim)}` : `${formatarDia(inicio)} – ${formatarDia(fim)}`;
}

export function CardEmprestimo({ loan, hoje }: { loan: EmprestimoResumo; hoje: Date }) {
  const visual = statusVisual(loan, hoje);
  const atrasado = visual === "ATRASADO";
  const total = duracaoEmDias({ inicio: loan.dataInicio, fim: loan.dataFim });
  const restantes = Math.max(0, diferencaEmDias(loan.dataFim, hoje) + 1);
  const cancelavel = loan.status === "SOLICITADO" || loan.status === "APROVADO";
  const ate = diferencaEmDias(loan.dataInicio, hoje);

  return (
    <article className={cn("flex h-full flex-col gap-4 rounded-xl border bg-card p-4", atrasado && "border-status-overdue-fg/50")}>
      <div className="flex gap-4">
        <EquipamentoImagem url={loan.equipment.imagemUrl} alt="" categoria={loan.equipment.category.slug} className="size-16 shrink-0 rounded-lg border [&_svg]:size-7" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            {loan.unit ? <span className="truncate font-mono text-xs text-muted-foreground">{loan.unit.patrimonio}</span> : <span className="truncate text-xs text-muted-foreground">{loan.equipment.category.nome}</span>}
            <StatusBadge status={visual} />
          </div>
          <h2 className="mt-1 truncate text-base font-semibold">
            <Link href={`/emprestimos/${loan.id}`} className="rounded-sm hover:underline">
              {loan.equipment.nome}
            </Link>
          </h2>
          <p className="num text-sm text-muted-foreground">{periodoTexto(loan.dataInicio, loan.dataFim)}</p>
        </div>
      </div>

      {atrasado && (
        <p className="num flex items-center gap-2 rounded-lg bg-status-overdue px-3 py-2 text-sm text-status-overdue-fg">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          Atrasado há {diasDeAtraso(loan, hoje)} {diasDeAtraso(loan, hoje) === 1 ? "dia" : "dias"} · Devolva na TI o quanto antes
        </p>
      )}

      {loan.status === "RETIRADO" && (
        <div className="flex flex-col gap-2">
          <div className="num flex justify-between text-xs">
            <span className="text-muted-foreground">{atrasado ? "Prazo utilizado" : "Tempo restante"}</span>
            <span className={atrasado ? "font-medium text-status-overdue-fg" : restantes <= 2 ? "font-medium text-warning" : "font-medium text-primary"}>
              {atrasado ? "Prazo vencido" : restantes === 1 ? "Último dia" : `${restantes} de ${total} dias restantes`}
            </span>
          </div>
          <BarraPrazo valor={progressoDoPrazo(loan, hoje)} tom={atrasado ? "vermelho" : restantes <= 2 ? "ambar" : "teal"} rotulo="Prazo utilizado" />
        </div>
      )}
      {loan.status === "APROVADO" && (
        <div className="num flex justify-between text-xs">
          <span className="text-muted-foreground">Retirada liberada</span>
          <span className="font-medium text-status-approved-fg">{ate <= 0 ? "Retire hoje na TI" : ate === 1 ? "Retire amanhã na TI" : `Retire a partir de ${formatarDiaCurto(loan.dataInicio)}`}</span>
        </div>
      )}
      {loan.status === "SOLICITADO" && (
        <div className="num flex justify-between text-xs">
          <span className="text-muted-foreground">Aguardando aprovação</span>
          <span className="font-medium text-status-requested-fg">
            {total} {total === 1 ? "dia solicitado" : "dias solicitados"}
          </span>
        </div>
      )}
      {loan.status === "RECUSADO" && loan.motivoRecusa && <p className="text-sm text-muted-foreground">Motivo: {loan.motivoRecusa}</p>}
      {loan.status === "DEVOLVIDO" && (
        <p className={cn("text-sm", loan.possuiOcorrencia ? "text-status-requested-fg" : "text-muted-foreground")}>
          {loan.possuiOcorrencia ? "Devolvido com ocorrência registrada" : "Devolvido sem pendências"}
          {loan.devolvidoEm && <span className="num"> · {formatarDiaCurto(loan.dataFim)}</span>}
        </p>
      )}

      {cancelavel && (
        <div className="mt-auto flex justify-end border-t pt-3">
          <BotaoCancelarPedido loanId={loan.id} equipamento={loan.equipment.nome} />
        </div>
      )}
    </article>
  );
}
