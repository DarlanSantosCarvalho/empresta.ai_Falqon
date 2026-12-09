"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EstadoErro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="flex flex-col items-center rounded-xl border bg-card px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-status-overdue text-status-overdue-fg">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-base font-semibold">Não foi possível carregar esta tela</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">Algo deu errado do nosso lado. Tente de novo em instantes.</p>
      <Button className="mt-5" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
