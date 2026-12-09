import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, ChevronRight, Pencil, Plus } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { StatusBadge } from "@/components/status-badge";
import { FormBaixa, FormEquipamento, FormManutencao, FormUnidade } from "@/components/gestor/formularios-inventario";
import { Button } from "@/components/ui/button";
import { listarInventario, type EquipamentoInventario } from "@/server/consultas/inventario";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Inventário" };

function Contagem({ rotulo, curto, n, classe }: { rotulo: string; curto: string; n: number; classe?: string }) {
  return (
    <span className="flex flex-col items-start lg:items-end">
      <span className="text-[11px] text-muted-foreground lg:hidden" aria-hidden>
        {curto}
      </span>
      <span className="sr-only">{rotulo}:</span>
      <span className={`num text-sm font-medium ${n > 0 ? (classe ?? "") : "text-muted-foreground"}`}>{n}</span>
    </span>
  );
}

function Unidades({ e }: { e: EquipamentoInventario }) {
  if (e.unidades.length === 0) return <p className="px-4 py-4 text-sm text-muted-foreground">Nenhuma unidade cadastrada.</p>;
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {e.unidades.map((u) => (
        <li key={u.id} className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-[120px_minmax(0,1fr)_120px] lg:grid-cols-[130px_170px_130px_minmax(0,1fr)_auto] lg:items-center lg:gap-4">
          <span className="font-mono text-xs">{u.patrimonio}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">{u.numeroSerie}</span>
          <StatusBadge status={u.status} className="justify-self-start" />
          <span className="truncate text-xs text-muted-foreground sm:col-span-3 lg:col-span-1">
            {u.conservacao}
            {u.observacoes ? ` · ${u.observacoes}` : ""}
          </span>
          <div className="flex flex-wrap gap-1 sm:col-span-3 lg:col-span-1 lg:justify-end">
            {u.status === "MANUTENCAO" && (
              <FormManutencao unidade={u} gatilho={<Button size="sm" className="h-9">Concluir manutenção</Button>} />
            )}
            {u.status !== "BAIXADA" && (
              <FormUnidade equipmentId={e.id} equipamento={e.nome} unidade={u} gatilho={<Button size="sm" variant="ghost" className="h-9">Editar</Button>} />
            )}
            {(u.status === "DISPONIVEL" || u.status === "MANUTENCAO") && (
              <FormBaixa unidade={u} gatilho={<Button size="sm" variant="ghost" className="h-9 text-destructive">Dar baixa</Button>} />
            )}
            <Button size="sm" variant="ghost" className="h-9 text-primary" render={<Link href={`/gestor/unidades/${u.id}`} />} nativeButton={false}>
              Ver histórico
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function InventarioPage() {
  await exigirGestor();
  const { equipamentos, categorias } = await listarInventario();

  return (
    <>
      <CabecalhoPagina
        titulo="Inventário"
        descricao="Modelos, unidades patrimoniais e disponibilidade da TI."
        acoes={
          <FormEquipamento
            categorias={categorias}
            gatilho={
              <Button className="h-11">
                <Plus aria-hidden /> Novo equipamento
              </Button>
            }
          />
        }
      />
      {equipamentos.length === 0 ? (
        <EstadoVazio icone={Boxes} titulo="Inventário vazio" descricao="Cadastre o primeiro equipamento para começar a emprestar." />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="hidden grid-cols-[minmax(0,1fr)_180px_80px_100px_110px_110px] gap-4 border-b bg-surface-low px-4 py-3 text-xs font-medium text-muted-foreground lg:grid">
            <span>Modelo</span>
            <span>Categoria</span>
            <span className="text-right">Total</span>
            <span className="text-right">Disponíveis</span>
            <span className="text-right">Emprestadas</span>
            <span className="text-right">Manutenção</span>
          </div>
          <ul className="divide-y">
            {equipamentos.map((e) => (
              <li key={e.id}>
                <details className="group">
                  <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)] gap-3 px-4 py-4 hover:bg-surface-low/60 lg:grid-cols-[minmax(0,1fr)_180px_80px_100px_110px_110px] lg:items-center lg:gap-4 [&::-webkit-details-marker]:hidden">
                    <span className="flex min-w-0 items-center gap-2">
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
                      <span className="truncate font-medium">{e.nome}</span>
                      {!e.ativo && <span className="rounded-full bg-status-cancelled px-2 py-0.5 text-xs text-status-cancelled-fg">Fora do catálogo</span>}
                    </span>
                    <span className="hidden text-sm text-muted-foreground lg:block">{e.categoria.nome}</span>
                    <span className="grid grid-cols-4 gap-2 pl-6 lg:contents">
                      <Contagem rotulo="Total" curto="Total" n={e.total} classe="text-foreground" />
                      <Contagem rotulo="Disponíveis" curto="Disp." n={e.disponiveis} classe="text-status-available-fg" />
                      <Contagem rotulo="Emprestadas" curto="Empr." n={e.emprestadas} classe="text-status-approved-fg" />
                      <Contagem rotulo="Manutenção" curto="Manut." n={e.manutencao} classe="text-status-requested-fg" />
                    </span>
                  </summary>
                  <div className="flex flex-col gap-3 border-t bg-surface-low px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-auto text-xs text-muted-foreground">
                        {e.marca} · {e.categoria.nome} · até {e.prazoMaximoDias} dias{e.baixadas ? ` · ${e.baixadas} baixada(s)` : ""}
                      </span>
                      <FormEquipamento
                        categorias={categorias}
                        equipamento={e}
                        gatilho={
                          <Button size="sm" variant="outline" className="h-9">
                            <Pencil aria-hidden /> Editar equipamento
                          </Button>
                        }
                      />
                      <FormUnidade
                        equipmentId={e.id}
                        equipamento={e.nome}
                        gatilho={
                          <Button size="sm" variant="outline" className="h-9">
                            <Plus aria-hidden /> Nova unidade
                          </Button>
                        }
                      />
                    </div>
                    <Unidades e={e} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
