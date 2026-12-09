"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type Props = {
  categorias: { slug: string; nome: string }[];
  q: string;
  categoria: string;
  disponiveis: boolean;
};

function montarUrl(pathname: string, p: { q: string; categoria: string; disponiveis: boolean }) {
  const s = new URLSearchParams();
  if (p.q.trim()) s.set("q", p.q.trim());
  if (p.categoria) s.set("categoria", p.categoria);
  if (p.disponiveis) s.set("disponiveis", "1");
  const qs = s.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function FiltrosCatalogo({ categorias, q, categoria, disponiveis }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [busca, setBusca] = useState(q);
  const [, iniciar] = useTransition();
  const primeira = useRef(true);

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const t = setTimeout(() => iniciar(() => router.replace(montarUrl(pathname, { q: busca, categoria, disponiveis }), { scroll: false })), 300);
    return () => clearTimeout(t);
    // Só a busca dispara este efeito; filtros mudam por link/switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  const chips = [{ slug: "", nome: "Todos" }, ...categorias];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="busca-catalogo" className="sr-only">
            Buscar por modelo, categoria ou especificação
          </label>
          <input
            id="busca-catalogo"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por modelo, categoria ou especificação…"
            className="h-11 w-full rounded-md border bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-medium sm:justify-end">
          Somente disponíveis
          <Switch
            checked={disponiveis}
            onCheckedChange={(v) => iniciar(() => router.replace(montarUrl(pathname, { q: busca, categoria, disponiveis: v }), { scroll: false }))}
          />
        </label>
      </div>
      <nav aria-label="Categorias" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex gap-2 pb-1">
          {chips.map((c) => {
            const ativo = c.slug === categoria;
            return (
              <li key={c.slug || "todos"} className="shrink-0">
                <Link
                  href={montarUrl(pathname, { q: busca, categoria: c.slug, disponiveis })}
                  scroll={false}
                  replace
                  aria-current={ativo ? "true" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    ativo ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-secondary",
                  )}
                >
                  {c.nome}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
