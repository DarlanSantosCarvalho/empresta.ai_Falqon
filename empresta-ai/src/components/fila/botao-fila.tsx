"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { entrarNaFilaAction, sairDaFilaAction } from "@/server/actions/fila";

export function BotaoEntrarFila({ equipmentId, className }: { equipmentId: string; className?: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <Button
      variant="outline"
      className={cn("h-11", className)}
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await entrarNaFilaAction({ id: equipmentId });
          if (r.ok) toast.success("Você entrou na lista de espera. Avisaremos quando chegar sua vez.");
          else toast.error(r.error);
        })
      }
    >
      {pendente && <Loader2 className="animate-spin" aria-hidden />}
      Entrar na fila
    </Button>
  );
}

export function BotaoSairFila({ entradaId, className }: { entradaId: string; className?: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <Button
      variant="outline"
      className={cn("h-10", className)}
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await sairDaFilaAction({ id: entradaId });
          if (r.ok) toast.success("Você saiu da lista de espera.");
          else toast.error(r.error);
        })
      }
    >
      {pendente && <Loader2 className="animate-spin" aria-hidden />}
      Sair da fila
    </Button>
  );
}
