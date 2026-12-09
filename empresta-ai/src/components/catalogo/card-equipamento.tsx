import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { BotaoEntrarFila } from "@/components/fila/botao-fila";
import type { ItemCatalogo } from "@/server/consultas/catalogo";

export function Disponibilidade({ livres, total, fila }: { livres: number; total: number; fila: number }) {
  if (livres > 0) {
    return (
      <p className="num flex items-center gap-2 text-xs font-medium text-primary">
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
        {livres} de {total} disponíveis
      </p>
    );
  }
  return (
    <p className="num flex items-center gap-2 text-xs font-medium text-warning">
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      Indisponível{fila > 0 ? ` · ${fila} na fila` : ""}
    </p>
  );
}

export function CardEquipamento({ item }: { item: ItemCatalogo }) {
  const href = `/catalogo/${item.id}`;
  return (
    <article className="group flex w-full flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-outline/60">
      <Link href={href} tabIndex={-1} aria-hidden className="block">
        <EquipamentoImagem url={item.imagemUrl} alt="" categoria={item.categoria.slug} className="aspect-[16/10] w-full border-b" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{item.categoria.nome}</span>
          <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">Até {item.prazoMaximoDias} dias</span>
        </div>
        <h2 className="text-base leading-snug font-semibold">
          <Link href={href} className="rounded-sm hover:underline focus-visible:underline">
            {item.nome}
          </Link>
        </h2>
        {item.resumo && <p className="text-xs text-muted-foreground">{item.resumo}</p>}
        <div className="mt-1">
          <Disponibilidade livres={item.livres} total={item.total} fila={item.fila} />
        </div>
        <div className="mt-auto pt-3">
          {item.livres > 0 ? (
            <Button className="h-11 w-full" render={<Link href={href} />} nativeButton={false}>
              Solicitar empréstimo
            </Button>
          ) : item.minhaPosicao ? (
            <Button variant="outline" className="h-11 w-full" render={<Link href="/fila" />} nativeButton={false}>
              Na fila · {item.minhaPosicao}º lugar
            </Button>
          ) : (
            <BotaoEntrarFila equipmentId={item.id} className="w-full" />
          )}
        </div>
      </div>
    </article>
  );
}
