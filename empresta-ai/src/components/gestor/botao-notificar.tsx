"use client";

import { useTransition } from "react";
import { BellRing, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { notificarAtraso } from "@/server/actions/emprestimos";

export function BotaoNotificar({ loanId, enviadoHoje }: { loanId: string; enviadoHoje: boolean }) {
  const [pendente, iniciar] = useTransition();
  if (enviadoHoje) {
    return (
      <Button variant="outline" className="h-10" disabled>
        <Check aria-hidden /> Notificado hoje
      </Button>
    );
  }
  return (
    <Button
      variant="outline"
      className="h-10 border-status-overdue-fg/40 text-status-overdue-fg"
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await notificarAtraso({ id: loanId });
          if (r.ok) toast.success("Lembrete de atraso enviado.");
          else toast.error(r.error);
        })
      }
    >
      {pendente ? <Loader2 className="animate-spin" aria-hidden /> : <BellRing aria-hidden />}
      Notificar
    </Button>
  );
}
