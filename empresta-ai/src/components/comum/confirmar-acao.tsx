"use client";

import { useState, useTransition, type ReactElement, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Resultado } from "@/server/actions/resultado";

type Props = {
  gatilho: ReactElement;
  titulo: string;
  descricao: ReactNode;
  confirmar: string;
  destrutivo?: boolean;
  sucesso: string;
  acao: () => Promise<Resultado<unknown>>;
  aoConcluir?: () => void;
};

/** Diálogo de confirmação para ações irreversíveis, com estado pendente e toast. */
export function ConfirmarAcao({ gatilho, titulo, descricao, confirmar, destrutivo, sucesso, acao, aoConcluir }: Props) {
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciar] = useTransition();
  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger render={gatilho} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11" disabled={pendente}>
            Voltar
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-11"
            variant={destrutivo ? "destructive" : "default"}
            disabled={pendente}
            onClick={() =>
              iniciar(async () => {
                const r = await acao();
                if (r.ok) {
                  toast.success(sucesso);
                  setAberto(false);
                  aoConcluir?.();
                } else toast.error(r.error);
              })
            }
          >
            {pendente && <Loader2 className="animate-spin" aria-hidden />}
            {confirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
