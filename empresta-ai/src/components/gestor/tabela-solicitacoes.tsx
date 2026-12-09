"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/status-badge";
import { BotaoAprovar, BotaoRecusar } from "./acoes-pedido";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { StatusVisual } from "@/lib/status";
import { unidadesParaAprovacao } from "@/server/actions/emprestimos";

export type LinhaSolicitacao = {
  id: string;
  status: StatusVisual;
  pendente: boolean;
  colaborador: string;
  departamento: string;
  equipamento: string;
  periodo: string;
  dias: number;
  prazoMaximo: number;
  solicitadoEm: string;
  finalidade: string | null;
  patrimonio: string | null;
  motivoRecusa: string | null;
};

type Unidade = { id: string; patrimonio: string; status: string; livre: boolean };

function EscolhaUnidade({ loanId, valor, onChange }: { loanId: string; valor: string | null; onChange: (v: string | null) => void }) {
  const [dados, setDados] = useState<{ unidades: Unidade[]; sugeridaId: string | null } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  useEffect(() => {
    iniciar(async () => {
      const r = await unidadesParaAprovacao({ id: loanId });
      if (r.ok) {
        setDados(r.data);
        onChange(r.data.sugeridaId);
      } else setErro(r.error);
    });
    // Recarrega só quando muda o pedido.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loanId]);

  if (erro) return <p className="text-sm text-destructive">{erro}</p>;
  if (!dados)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Verificando unidades livres…
      </p>
    );
  if (!dados.sugeridaId) return <p className="rounded-lg bg-status-overdue px-3 py-2 text-sm text-status-overdue-fg">Nenhuma unidade livre nesse período. Recuse o pedido ou aguarde uma devolução.</p>;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Unidade</legend>
      <div className="flex flex-col gap-2" role="radiogroup">
        {dados.unidades.map((u) => (
          <label
            key={u.id}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm",
              u.livre ? "cursor-pointer hover:bg-secondary" : "cursor-not-allowed opacity-60",
              valor === u.id && "border-primary bg-accent/50",
            )}
          >
            <input type="radio" name={`unidade-${loanId}`} value={u.id} checked={valor === u.id} disabled={!u.livre} onChange={() => onChange(u.id)} className="size-4 accent-[var(--primary)]" />
            <span className="font-mono">{u.patrimonio}</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {u.id === dados.sugeridaId ? "Sugerida" : u.livre ? "Livre" : u.status === "MANUTENCAO" ? "Em manutenção" : "Reservada no período"}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Detalhes({ linha, fechar }: { linha: LinhaSolicitacao; fechar: () => void }) {
  const [unidade, setUnidade] = useState<string | null>(null);
  const campos: [string, string][] = [
    ["Colaborador", `${linha.colaborador} · ${linha.departamento}`],
    ["Equipamento", linha.equipamento],
    ["Período", `${linha.periodo} (${linha.dias} de até ${linha.prazoMaximo} dias)`],
    ["Solicitado em", linha.solicitadoEm],
    ["Finalidade", linha.finalidade || "—"],
  ];
  if (linha.patrimonio) campos.push(["Unidade", linha.patrimonio]);
  if (linha.motivoRecusa) campos.push(["Motivo da recusa", linha.motivoRecusa]);

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
      <StatusBadge status={linha.status} className="self-start" />
      <dl className="flex flex-col gap-3">
        {campos.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className={cn("num text-sm font-medium", k === "Unidade" && "font-mono")}>{v}</dd>
          </div>
        ))}
      </dl>
      {linha.pendente && <EscolhaUnidade loanId={linha.id} valor={unidade} onChange={setUnidade} />}
      <div className="mt-auto flex gap-2 border-t pt-4 [&>*]:flex-1">
        {linha.pendente ? (
          <>
            <BotaoRecusar loanId={linha.id} colaborador={linha.colaborador} className="h-11" aoConcluir={fechar} />
            <BotaoAprovar loanId={linha.id} unitId={unidade} className="h-11" aoConcluir={fechar} />
          </>
        ) : (
          <Button variant="outline" className="h-11" render={<Link href={`/emprestimos/${linha.id}`} />} nativeButton={false}>
            Abrir empréstimo
          </Button>
        )}
      </div>
    </div>
  );
}

export function TabelaSolicitacoes({ linhas }: { linhas: LinhaSolicitacao[] }) {
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const desktop = useMediaQuery("(min-width: 1024px)", true);
  const aberta = linhas.find((l) => l.id === abertaId) ?? null;

  const botao = (l: LinhaSolicitacao) => (
    <Button variant="outline" className={cn("h-10", l.pendente && "text-primary")} onClick={() => setAbertaId(l.id)}>
      {l.pendente ? "Analisar" : "Detalhes"}
    </Button>
  );

  return (
    <>
      {/* Desktop: tabela */}
      <div className="hidden overflow-hidden rounded-xl border bg-card lg:block">
        <table className="w-full text-sm">
          <thead className="bg-surface-low text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Colaborador</th>
              <th scope="col" className="px-4 py-3 font-medium">Equipamento</th>
              <th scope="col" className="px-4 py-3 font-medium">Período</th>
              <th scope="col" className="px-4 py-3 font-medium">Solicitado em</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {linhas.map((l) => (
              <tr key={l.id} className="hover:bg-surface-low/60">
                <td className="px-4 py-3">
                  <StatusBadge status={l.status} />
                </td>
                <td className="px-4 py-3 font-medium">{l.colaborador}</td>
                <td className="px-4 py-3">{l.equipamento}</td>
                <td className="num px-4 py-3">{l.periodo}</td>
                <td className="num px-4 py-3 text-xs text-muted-foreground">{l.solicitadoEm}</td>
                <td className="px-4 py-3 text-right">{botao(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <ul className="flex flex-col gap-3 lg:hidden">
        {linhas.map((l) => (
          <li key={l.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{l.colaborador}</p>
                <p className="truncate text-sm text-muted-foreground">{l.equipamento}</p>
              </div>
              <StatusBadge status={l.status} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="num text-sm">{l.periodo}</span>
              {botao(l)}
            </div>
          </li>
        ))}
      </ul>

      <Sheet open={!!aberta} onOpenChange={(v) => !v && setAbertaId(null)}>
        <SheetContent side={desktop ? "right" : "bottom"} className={cn(desktop ? "w-full sm:max-w-md" : "max-h-[90dvh] rounded-t-2xl")}>
          {aberta && (
            <>
              <SheetHeader>
                <SheetTitle>{aberta.pendente ? "Analisar pedido" : "Detalhes do pedido"}</SheetTitle>
                <SheetDescription>
                  {aberta.colaborador} · {aberta.equipamento}
                </SheetDescription>
              </SheetHeader>
              <Detalhes key={aberta.id} linha={aberta} fechar={() => setAbertaId(null)} />
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
