"use client";

import Link from "next/link";
import { useTransition } from "react";
import { CircleCheck, CircleX, Clock, CheckCheck, TriangleAlert, CalendarClock, Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { marcarAvisoAction, marcarTodosAvisosAction } from "@/server/actions/avisos";

type Aviso = { id: string; tipo: string; titulo: string; mensagem: string; link: string | null; lida: boolean; quando: string };

const ICONES: Record<string, { icone: typeof Bell; classe: string }> = {
  PEDIDO_APROVADO: { icone: CircleCheck, classe: "bg-status-approved text-status-approved-fg" },
  PEDIDO_RECUSADO: { icone: CircleX, classe: "bg-status-cancelled text-status-cancelled-fg" },
  FILA_SUA_VEZ: { icone: Clock, classe: "bg-status-checked-out text-status-checked-out-fg" },
  DEVOLUCAO_OCORRENCIA: { icone: TriangleAlert, classe: "bg-status-overdue text-status-overdue-fg" },
  LEMBRETE_ATRASO: { icone: CalendarClock, classe: "bg-status-requested text-status-requested-fg" },
};

export function MarcarTodos({ desabilitado }: { desabilitado: boolean }) {
  const [pendente, iniciar] = useTransition();
  return (
    <Button
      variant="outline"
      className="h-11"
      disabled={desabilitado || pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await marcarTodosAvisosAction();
          if (!r.ok) toast.error(r.error);
        })
      }
    >
      {pendente ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCheck aria-hidden />}
      Marcar todas como lidas
    </Button>
  );
}

function ItemAviso({ aviso }: { aviso: Aviso }) {
  const [pendente, iniciar] = useTransition();
  const { icone: Icone, classe } = ICONES[aviso.tipo] ?? { icone: Bell, classe: "bg-secondary text-muted-foreground" };
  const alternar = (lida: boolean) =>
    iniciar(async () => {
      const r = await marcarAvisoAction({ id: aviso.id, lida });
      if (!r.ok) toast.error(r.error);
    });

  return (
    <li className={cn("grid grid-cols-[40px_minmax(0,1fr)] gap-x-4 px-4 py-4 sm:grid-cols-[40px_minmax(0,1fr)_auto] sm:px-5", !aviso.lida && "bg-accent/40")}>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", classe)}>
        <Icone className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          {!aviso.lida && (
            <>
              <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
              <span className="sr-only">Não lido:</span>
            </>
          )}
          {aviso.link ? (
            <Link href={aviso.link} onClick={() => !aviso.lida && alternar(true)} className="rounded-sm hover:underline">
              {aviso.titulo}
            </Link>
          ) : (
            aviso.titulo
          )}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{aviso.mensagem}</p>
        <p className="num mt-1 text-xs text-muted-foreground">{aviso.quando}</p>
      </div>
      <Button variant="ghost" size="sm" className="col-start-2 -ml-3 h-10 justify-self-start text-primary sm:col-start-3 sm:ml-0 sm:self-start" disabled={pendente} onClick={() => alternar(!aviso.lida)}>
        {aviso.lida ? "Marcar não lida" : "Marcar lida"}
      </Button>
    </li>
  );
}

export function ListaAvisos({ avisos }: { avisos: Aviso[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card" aria-live="polite">
      {avisos.map((a) => (
        <ItemAviso key={a.id} aviso={a} />
      ))}
    </ul>
  );
}
