import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, Bell, Boxes, ClipboardList, Clock, LayoutDashboard, LayoutGrid, PackageOpen, UserRound } from "lucide-react";

export type Contador = "emprestimos" | "fila" | "avisos" | "solicitacoes";
export type ItemNav = { href: string; rotulo: string; icone: LucideIcon; contador?: Contador; exato?: boolean };

export const NAV_COLABORADOR: ItemNav[] = [
  { href: "/catalogo", rotulo: "Catálogo", icone: LayoutGrid },
  { href: "/emprestimos", rotulo: "Empréstimos", icone: PackageOpen, contador: "emprestimos" },
  { href: "/fila", rotulo: "Fila", icone: Clock, contador: "fila" },
  { href: "/avisos", rotulo: "Avisos", icone: Bell, contador: "avisos" },
  { href: "/perfil", rotulo: "Perfil", icone: UserRound },
];

export const NAV_GESTAO: ItemNav[] = [
  { href: "/gestor", rotulo: "Painel", icone: LayoutDashboard, exato: true },
  { href: "/gestor/solicitacoes", rotulo: "Solicitações", icone: ClipboardList, contador: "solicitacoes" },
  { href: "/gestor/movimentacoes", rotulo: "Retiradas e devoluções", icone: ArrowLeftRight },
  { href: "/gestor/inventario", rotulo: "Inventário", icone: Boxes },
];

export const ABAS_GESTOR: ItemNav[] = [
  { href: "/gestor", rotulo: "Painel", icone: LayoutDashboard, exato: true },
  { href: "/gestor/solicitacoes", rotulo: "Solicitações", icone: ClipboardList, contador: "solicitacoes" },
  { href: "/gestor/inventario", rotulo: "Inventário", icone: Boxes },
  { href: "/avisos", rotulo: "Avisos", icone: Bell, contador: "avisos" },
  { href: "/perfil", rotulo: "Perfil", icone: UserRound },
];

export function estaAtivo(pathname: string, item: ItemNav) {
  if (item.exato) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}
