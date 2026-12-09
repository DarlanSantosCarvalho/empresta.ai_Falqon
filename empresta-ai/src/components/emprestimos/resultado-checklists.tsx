import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Check = { id: string; tipo: "RETIRADA" | "DEVOLUCAO"; texto: string; conforme: boolean; observacao: string | null; ordem: number };

function Marca({ conforme }: { conforme: boolean }) {
  return conforme ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-status-available-fg">
      <Check className="size-3.5" aria-hidden /> Conforme
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-status-overdue-fg">
      <X className="size-3.5" aria-hidden /> Não conforme
    </span>
  );
}

/** Snapshot dos checklists: "saiu assim / voltou assim". */
export function ResultadoChecklists({ checks }: { checks: Check[] }) {
  const retirada = checks.filter((c) => c.tipo === "RETIRADA");
  const devolucao = checks.filter((c) => c.tipo === "DEVOLUCAO");
  if (retirada.length === 0 && devolucao.length === 0) return null;
  const linhas = retirada.length ? retirada : devolucao;
  const porOrdemDev = new Map(devolucao.map((c) => [c.ordem, c]));

  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="hidden grid-cols-[1fr_160px_160px] gap-4 border-b bg-surface-low px-4 py-2 text-xs font-medium text-muted-foreground sm:grid">
        <span>Item</span>
        <span>Saiu assim</span>
        <span>Voltou assim</span>
      </div>
      <ul className="divide-y">
        {linhas.map((r) => {
          const ret = retirada.find((x) => x.ordem === r.ordem);
          const dev = porOrdemDev.get(r.ordem);
          const piorou = ret?.conforme && dev && !dev.conforme;
          return (
            <li key={r.id} className={cn("grid gap-2 px-4 py-3 text-sm sm:grid-cols-[1fr_160px_160px] sm:gap-4", piorou && "bg-status-overdue/40")}>
              <span className="font-medium">{r.texto}</span>
              <div>
                <span className="text-xs text-muted-foreground sm:hidden">Saiu: </span>
                {ret ? <Marca conforme={ret.conforme} /> : <span className="text-xs text-muted-foreground">—</span>}
                {ret?.observacao && <p className="mt-1 text-xs text-muted-foreground">{ret.observacao}</p>}
              </div>
              <div>
                <span className="text-xs text-muted-foreground sm:hidden">Voltou: </span>
                {dev ? <Marca conforme={dev.conforme} /> : <span className="text-xs text-muted-foreground">Ainda não devolvido</span>}
                {dev?.observacao && <p className="mt-1 text-xs text-muted-foreground">{dev.observacao}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
