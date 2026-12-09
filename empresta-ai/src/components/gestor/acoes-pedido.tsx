"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { aprovarEmprestimo, recusarEmprestimo } from "@/server/actions/emprestimos";

export function BotaoAprovar({ loanId, unitId, className, aoConcluir }: { loanId: string; unitId?: string | null; className?: string; aoConcluir?: () => void }) {
  const [pendente, iniciar] = useTransition();
  return (
    <Button
      className={cn("h-10", className)}
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await aprovarEmprestimo({ loanId, unitId });
          if (r.ok) {
            toast.success(`Pedido aprovado. Unidade ${r.data.patrimonio} reservada.`);
            aoConcluir?.();
          } else toast.error(r.error);
        })
      }
    >
      {pendente && <Loader2 className="animate-spin" aria-hidden />}
      Aprovar
    </Button>
  );
}

export function BotaoRecusar({ loanId, colaborador, className, aoConcluir }: { loanId: string; colaborador: string; className?: string; aoConcluir?: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  return (
    <Dialog open={aberto} onOpenChange={(v) => (setAberto(v), setErro(null))}>
      <DialogTrigger render={<Button variant="outline" className={cn("h-10 text-destructive", className)} />}>Recusar</DialogTrigger>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            iniciar(async () => {
              const r = await recusarEmprestimo({ loanId, motivo });
              if (r.ok) {
                toast.success("Pedido recusado. O colaborador foi avisado.");
                setAberto(false);
                setMotivo("");
                aoConcluir?.();
              } else setErro(r.error);
            });
          }}
          className="flex flex-col gap-4"
        >
          <DialogHeader>
            <DialogTitle>Recusar pedido</DialogTitle>
            <DialogDescription>{colaborador} verá o motivo na notificação.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`motivo-${loanId}`}>Motivo da recusa</Label>
            <Textarea
              id={`motivo-${loanId}`}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={300}
              required
              aria-invalid={!!erro || undefined}
              aria-describedby={`erro-motivo-${loanId}`}
              placeholder="Ex.: período reservado para outra equipe"
            />
            <p id={`erro-motivo-${loanId}`} aria-live="polite" className="min-h-5 text-sm text-destructive">
              {erro}
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" variant="destructive" className="h-11" disabled={pendente || motivo.trim().length < 3}>
              {pendente && <Loader2 className="animate-spin" aria-hidden />}
              Recusar pedido
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
