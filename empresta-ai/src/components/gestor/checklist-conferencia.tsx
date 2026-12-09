"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, CircleAlert, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { resultadoChecklist } from "@/lib/domain/checklist";
import { registrarDevolucao, registrarRetirada } from "@/server/actions/emprestimos";

type Item = { id: string; texto: string; ordem: number };
type Resposta = { conforme: boolean | null; observacao: string };
type Saida = { conforme: boolean; observacao: string | null };

type Props = {
  modo: "RETIRADA" | "DEVOLUCAO";
  loanId: string;
  itens: Item[];
  /** Na devolução: estado registrado na retirada, por ordem. */
  saida?: Record<number, Saida>;
  dataRetirada?: string;
  colaborador: string;
};

function Segmentado({ nome, valor, onChange, rotulo }: { nome: string; valor: boolean | null; onChange: (v: boolean) => void; rotulo: string }) {
  const opcoes = [
    { v: true, r: "Conforme", icone: Check, ativo: "border-primary bg-accent text-accent-foreground" },
    { v: false, r: "Não conforme", icone: X, ativo: "border-status-overdue-fg bg-status-overdue text-status-overdue-fg" },
  ];
  return (
    <div role="radiogroup" aria-label={rotulo} className="grid grid-cols-2 gap-2">
      {opcoes.map((o) => {
        const sel = valor === o.v;
        return (
          <label
            key={String(o.v)}
            className={cn(
              "relative flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md border bg-surface-low px-3 text-sm font-medium transition-colors select-none hover:bg-secondary",
              "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background",
              sel && o.ativo,
            )}
          >
            <input type="radio" name={nome} className="sr-only" checked={sel} onChange={() => onChange(o.v)} />
            {sel && <o.icone className="size-4" aria-hidden />}
            {o.r}
          </label>
        );
      })}
    </div>
  );
}

export function ChecklistConferencia({ modo, loanId, itens, saida, dataRetirada, colaborador }: Props) {
  const router = useRouter();
  const [respostas, setRespostas] = useState<Record<string, Resposta>>(() => Object.fromEntries(itens.map((i) => [i.id, { conforme: null, observacao: "" }])));
  const [termo, setTermo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [pendente, iniciar] = useTransition();
  const devolucao = modo === "DEVOLUCAO";

  const resultado = resultadoChecklist(itens.map((i) => ({ texto: i.texto, ...respostas[i.id] })));
  const pronto = resultado.completo && (devolucao || termo);

  function atualizar(id: string, r: Partial<Resposta>) {
    setRespostas((atual) => ({ ...atual, [id]: { ...atual[id], ...r } }));
  }

  function resumo() {
    const faltam = resultado.total - resultado.respondidos;
    if (faltam > 0) return devolucao ? `Responda todos os ${resultado.total} itens para concluir` : `Responda os ${resultado.total} itens e aceite o termo`;
    if (resultado.semObservacao > 0) return "Descreva o problema em cada item não conforme";
    if (!devolucao && !termo) return "Aceite o termo de responsabilidade";
    if (resultado.naoConformidades > 0)
      return devolucao
        ? `${resultado.naoConformidades} não conformidade(s): a unidade irá para manutenção`
        : `${resultado.naoConformidades} item(ns) registrado(s) com ressalva`;
    return devolucao ? "Tudo conforme: a unidade volta a ficar disponível" : "Tudo conforme: pronto para entregar";
  }

  function concluir() {
    setTentou(true);
    if (!pronto) return;
    if (devolucao) {
      setConfirmando(true);
      return;
    }
    enviar();
  }

  function enviar() {
    const payload = itens.map((i) => ({ itemId: i.id, conforme: respostas[i.id].conforme, observacao: respostas[i.id].observacao }));
    iniciar(async () => {
      const r = devolucao ? await registrarDevolucao({ loanId, respostas: payload }) : await registrarRetirada({ loanId, respostas: payload, termoAceito: termo });
      if (r.ok) {
        setConfirmando(false);
        toast.success(devolucao ? (resultado.naoConformidades ? "Devolução registrada. Unidade enviada para manutenção e colaborador avisado." : "Devolução registrada. Unidade disponível.") : "Retirada registrada.");
        router.push("/gestor/movimentacoes");
      } else {
        setConfirmando(false);
        toast.error(r.error);
      }
    });
  }

  const pct = resultado.total ? Math.round((resultado.respondidos / resultado.total) * 100) : 0;

  return (
    <>
      <div className="mt-8 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold">Checklist de conferência</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {devolucao ? "Compare o estado atual com o registro da retirada antes de concluir." : "Registre o estado da unidade antes de entregá-la ao colaborador."}
          </p>
        </div>
        <p className="num text-sm font-medium" aria-live="polite">
          {resultado.respondidos} de {resultado.total} itens conferidos
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>

      {devolucao && (
        <div className="mt-4 hidden grid-cols-[minmax(0,1fr)_160px_300px] gap-4 px-4 text-xs text-muted-foreground lg:grid">
          <span>Item de verificação</span>
          <span>Na retirada{dataRetirada ? ` (${dataRetirada})` : ""}</span>
          <span>Na devolução (hoje)</span>
        </div>
      )}

      <ol className="mt-3 flex flex-col gap-3">
        {itens.map((item, i) => {
          const r = respostas[item.id];
          const s = saida?.[item.ordem];
          const semObs = r.conforme === false && !r.observacao.trim();
          const naoRespondido = r.conforme === null;
          return (
            <li
              key={item.id}
              className={cn("rounded-xl border bg-card p-4", tentou && (naoRespondido || semObs) && "border-destructive/60", r.conforme === false && "border-status-overdue-fg/40")}
            >
              <div className={cn("grid gap-3", devolucao ? "lg:grid-cols-[minmax(0,1fr)_160px_300px] lg:items-center lg:gap-4" : "sm:grid-cols-[minmax(0,1fr)_320px] sm:items-center sm:gap-4")}>
                <p id={`item-${item.id}`} className="font-medium">
                  {i + 1}. {item.texto}
                </p>
                {devolucao && (
                  <div className="flex items-center gap-2 text-xs lg:block">
                    <span className="text-muted-foreground lg:hidden">Na retirada:</span>
                    {s ? (
                      <span
                        className={cn(
                          "inline-flex h-6 items-center gap-1 rounded-full px-2 font-medium",
                          s.conforme ? "bg-status-checked-out text-status-checked-out-fg" : "bg-status-overdue text-status-overdue-fg",
                        )}
                      >
                        {s.conforme ? <Check className="size-3" aria-hidden /> : <X className="size-3" aria-hidden />}
                        {s.conforme ? "Conforme" : "Não conforme"}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Sem registro</span>
                    )}
                    {s?.observacao && <p className="mt-1 text-muted-foreground">{s.observacao}</p>}
                  </div>
                )}
                <Segmentado nome={`r-${item.id}`} valor={r.conforme} onChange={(v) => atualizar(item.id, { conforme: v })} rotulo={`${item.texto}: resultado`} />
              </div>
              {r.conforme === false && (
                <div className="mt-3 flex flex-col gap-1.5">
                  <label htmlFor={`obs-${item.id}`} className="text-sm font-medium">
                    Descreva o problema <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    id={`obs-${item.id}`}
                    value={r.observacao}
                    onChange={(e) => atualizar(item.id, { observacao: e.target.value })}
                    maxLength={500}
                    required
                    aria-invalid={semObs || undefined}
                    aria-describedby={semObs ? `erro-${item.id}` : undefined}
                    placeholder="Ex.: trinca no canto inferior direito da tela"
                    className="min-h-20 w-full rounded-md border bg-card px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
                  />
                  {semObs && (
                    <p id={`erro-${item.id}`} className="text-xs text-destructive" aria-live="polite">
                      Observação obrigatória para item não conforme.
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!devolucao && (
        <section aria-labelledby="t-termo" className="mt-6 rounded-xl border bg-card p-4">
          <h3 id="t-termo" className="text-base font-semibold">
            Termo de responsabilidade
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {colaborador} declara receber o equipamento no estado registrado acima, compromete-se a usá-lo apenas para atividades da empresa, zelar por sua conservação e
            devolvê-lo até o fim do período, nas mesmas condições. Danos por mau uso ou extravio serão apurados pela TI.
          </p>
          <label className={cn("mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium", tentou && !termo && "text-destructive")}>
            <input type="checkbox" checked={termo} onChange={(e) => setTermo(e.target.checked)} className="size-5 accent-[var(--primary)]" required />
            O colaborador leu e aceitou o termo de responsabilidade
          </label>
        </section>
      )}

      {/* Rodapé fixo */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 border-t bg-background px-4 py-3 sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className={cn("flex items-center gap-2 text-sm", pronto ? (resultado.naoConformidades && devolucao ? "text-warning" : "text-primary") : "text-muted-foreground")}>
            {pronto ? <Check className="size-4 shrink-0" aria-hidden /> : <CircleAlert className="size-4 shrink-0" aria-hidden />}
            {resumo()}
          </p>
          <Button size="lg" onClick={concluir} disabled={!pronto || pendente} aria-disabled={!pronto}>
            {pendente && <Loader2 className="animate-spin" aria-hidden />}
            {devolucao ? "Concluir devolução" : "Concluir retirada"}
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{resultado.naoConformidades ? "Confirmar devolução com ocorrência?" : "Confirmar devolução?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {resultado.total - resultado.naoConformidades} de {resultado.total} itens conformes.{" "}
              {resultado.naoConformidades
                ? `A unidade irá para manutenção e ${colaborador} será notificado sobre ${resultado.naoConformidades === 1 ? "a não conformidade" : `as ${resultado.naoConformidades} não conformidades`}.`
                : "A unidade volta a ficar disponível e o primeiro da fila será avisado."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {resultado.naoConformidades > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {itens
                .filter((i) => respostas[i.id].conforme === false)
                .map((i) => (
                  <li key={i.id}>
                    <span className="font-medium">{i.texto}:</span> {respostas[i.id].observacao}
                  </li>
                ))}
            </ul>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11" disabled={pendente}>
              Revisar
            </AlertDialogCancel>
            <AlertDialogAction className="h-11" onClick={enviar} disabled={pendente}>
              {pendente && <Loader2 className="animate-spin" aria-hidden />}
              Confirmar devolução
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
