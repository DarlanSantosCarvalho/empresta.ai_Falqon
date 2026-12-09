import type { ReactNode } from "react";

export function CabecalhoPagina({ titulo, descricao, acoes }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight lg:text-[36px] lg:leading-[44px]">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-muted-foreground lg:text-base">{descricao}</p>}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}
