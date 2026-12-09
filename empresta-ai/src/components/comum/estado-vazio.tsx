import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EstadoVazio({ icone: Icone, titulo, descricao, acao }: { icone: LucideIcon; titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Icone className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-base font-semibold">{titulo}</h2>
      {descricao && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}
