"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, ChevronDown, Laptop, LogOut, PanelLeft, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ABAS_GESTOR, NAV_COLABORADOR, NAV_GESTAO, estaAtivo, type Contador, type ItemNav } from "./nav";
import { ThemeToggle } from "./theme-toggle";
import { sair } from "@/server/actions/auth";

type Props = {
  usuario: { nome: string; email: string; papel: "GESTOR" | "COLABORADOR" };
  contadores: Record<Contador, number>;
  children: ReactNode;
};

const CHAVE_SIDEBAR = "empresta:sidebar-recolhida";

export function AppShell({ usuario, contadores, children }: Props) {
  const pathname = usePathname();
  const [recolhida, setRecolhida] = useState(false);
  const gestor = usuario.papel === "GESTOR";

  useEffect(() => {
    // Preferência salva só existe no navegador.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecolhida(localStorage.getItem(CHAVE_SIDEBAR) === "1");
  }, []);

  function alternar() {
    setRecolhida((r) => {
      localStorage.setItem(CHAVE_SIDEBAR, r ? "0" : "1");
      return !r;
    });
  }

  const abas = gestor ? ABAS_GESTOR : NAV_COLABORADOR;

  return (
    <div className="min-h-dvh bg-background">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>

      {/* Sidebar desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-sidebar transition-[width] duration-200 ease-(--ease-standard) lg:flex",
          recolhida ? "w-16" : "w-60",
        )}
        aria-label="Navegação principal"
      >
        <div className={cn("flex h-16 items-center gap-2 px-3", recolhida ? "justify-center" : "justify-between")}>
          {!recolhida && <Marca />}
          <Button variant="ghost" size="icon" onClick={alternar} aria-label={recolhida ? "Expandir menu" : "Recolher menu"} aria-expanded={!recolhida}>
            <PanelLeft aria-hidden />
          </Button>
        </div>
        <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-2">
          {gestor && <GrupoNav titulo="Gestão" itens={NAV_GESTAO} pathname={pathname} recolhida={recolhida} contadores={contadores} />}
          <GrupoNav titulo={gestor ? "Colaborador" : undefined} itens={NAV_COLABORADOR} pathname={pathname} recolhida={recolhida} contadores={contadores} />
        </nav>
      </aside>

      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200 ease-(--ease-standard)", recolhida ? "lg:pl-16" : "lg:pl-60")}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background px-4 lg:h-16 lg:px-8">
          <div className="lg:hidden">
            <Marca />
          </div>
          <form action="/catalogo" role="search" className="relative hidden max-w-md flex-1 lg:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <label htmlFor="busca-global" className="sr-only">
              Buscar equipamentos
            </label>
            <input
              id="busca-global"
              name="q"
              type="search"
              placeholder="Buscar no Empresta.ai…"
              className="h-10 w-full rounded-md border bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </form>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              size="icon"
              className="relative"
              render={<Link href="/avisos" />}
              nativeButton={false}
              aria-label={contadores.avisos ? `Avisos, ${contadores.avisos} não lidos` : "Avisos"}
            >
              <Bell aria-hidden />
              {contadores.avisos > 0 && (
                <span className="num absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">
                  {contadores.avisos}
                </span>
              )}
            </Button>
            <MenuUsuario usuario={usuario} />
          </div>
        </header>

        <main id="conteudo" className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Abas inferiores mobile/tablet */}
      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-5">
          {abas.map((item) => {
            const ativo = estaAtivo(pathname, item);
            const n = item.contador ? contadores[item.contador] : 0;
            const Icone = item.icone;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium transition-colors min-[380px]:text-[11px]",
                    ativo ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="relative">
                    <Icone className="size-5" aria-hidden />
                    {n > 0 && (
                      <span className="num absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                        {n}
                        <span className="sr-only"> pendentes</span>
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate">{item.rotulo === "Retiradas e devoluções" ? "Movim." : item.rotulo}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function Marca() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-md font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Laptop className="size-4" aria-hidden />
      </span>
      Empresta.ai
    </Link>
  );
}

function GrupoNav({
  titulo,
  itens,
  pathname,
  recolhida,
  contadores,
}: {
  titulo?: string;
  itens: ItemNav[];
  pathname: string;
  recolhida: boolean;
  contadores: Record<Contador, number>;
}) {
  return (
    <div className="flex flex-col gap-1">
      {titulo && !recolhida && <p className="px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{titulo}</p>}
      {titulo && recolhida && <div className="mx-auto mb-1 h-px w-6 bg-border" aria-hidden />}
      <ul className="flex flex-col gap-1">
        {itens.map((item) => {
          const ativo = estaAtivo(pathname, item);
          const n = item.contador ? contadores[item.contador] : 0;
          const Icone = item.icone;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                title={recolhida ? item.rotulo : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  recolhida && "justify-center px-0",
                  ativo ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-foreground/80 hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icone className="size-[18px] shrink-0" aria-hidden />
                {recolhida ? (
                  <>
                    <span className="sr-only">{item.rotulo}</span>
                    {n > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" aria-hidden />}
                  </>
                ) : (
                  <>
                    <span className="flex-1 truncate">{item.rotulo}</span>
                    {n > 0 && (
                      <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground" aria-label={`${n} itens`}>
                        {n}
                      </span>
                    )}
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MenuUsuario({ usuario }: { usuario: Props["usuario"] }) {
  const iniciais = usuario.nome
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" className="h-10 gap-2 px-1.5 lg:pr-3" aria-label={`Menu de ${usuario.nome}`} />}
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground" aria-hidden>
          {iniciais}
        </span>
        <span className="hidden text-sm font-medium lg:inline">{usuario.nome}</span>
        <span className="hidden rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground xl:inline">
          {usuario.papel === "GESTOR" ? "Gestor" : "Colaborador"}
        </span>
        <ChevronDown className="hidden size-4 text-muted-foreground lg:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">{usuario.nome}</span>
            <span className="text-xs font-normal text-muted-foreground">{usuario.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/perfil" />}>
          <UserRound aria-hidden /> Perfil
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void sair()}>
          <LogOut aria-hidden /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
