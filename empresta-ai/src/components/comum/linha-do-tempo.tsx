import { formatarDataHora } from "@/lib/domain";

export function LinhaDoTempo({ eventos }: { eventos: { id: string; descricao: string; criadoEm: Date; ator: { nome: string } }[] }) {
  return (
    <ol className="relative flex flex-col gap-5 border-l pl-5">
      {eventos.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-background bg-primary" aria-hidden />
          <p className="text-sm">{e.descricao}</p>
          <p className="num mt-0.5 text-xs text-muted-foreground">
            {formatarDataHora(e.criadoEm)} · {e.ator.nome}
          </p>
        </li>
      ))}
    </ol>
  );
}
