import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { cn } from "@/lib/utils";
import { formatarDataHora } from "@/lib/domain";
import { historicoUnidade } from "@/server/consultas/inventario";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Histórico da unidade" };

const TITULOS: Record<string, string> = {
  EMPRESTIMO_SOLICITADO: "Solicitação",
  EMPRESTIMO_APROVADO: "Solicitação aprovada",
  EMPRESTIMO_RECUSADO: "Solicitação recusada",
  EMPRESTIMO_CANCELADO: "Pedido cancelado",
  EMPRESTIMO_RETIRADO: "Retirada",
  EMPRESTIMO_DEVOLVIDO: "Devolução",
  LEMBRETE_ENVIADO: "Lembrete de atraso",
  UNIDADE_CRIADA: "Unidade incluída",
  UNIDADE_EDITADA: "Dados atualizados",
  MANUTENCAO_CONCLUIDA: "Manutenção concluída",
  UNIDADE_BAIXADA: "Baixa do acervo",
};

const COR: Record<string, string> = {
  EMPRESTIMO_APROVADO: "bg-status-approved-fg",
  EMPRESTIMO_RETIRADO: "bg-status-checked-out-fg",
  EMPRESTIMO_DEVOLVIDO: "bg-status-returned-fg",
  MANUTENCAO_CONCLUIDA: "bg-status-available-fg",
  UNIDADE_BAIXADA: "bg-status-cancelled-fg",
  LEMBRETE_ENVIADO: "bg-status-overdue-fg",
};

export default async function UnidadePage(props: PageProps<"/gestor/unidades/[id]">) {
  await exigirGestor();
  const { id } = await props.params;
  const u = await historicoUnidade(id);
  if (!u) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <nav aria-label="Trilha" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/gestor/inventario" className="flex min-h-11 items-center gap-1.5 rounded-sm hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Inventário
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="font-mono text-foreground">
          {u.patrimonio}
        </span>
      </nav>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
        <EquipamentoImagem url={u.equipment.imagemUrl} alt="" categoria={u.equipment.category.slug} className="size-16 shrink-0 rounded-lg border [&_svg]:size-7" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{u.patrimonio}</span>
            <StatusBadge status={u.status} />
          </div>
          <h1 className="mt-1 text-xl font-semibold">{u.equipment.nome}</h1>
          <p className="font-mono text-xs text-muted-foreground">Série: {u.numeroSerie}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Conservação: {u.conservacao}
            {u.observacoes ? ` · ${u.observacoes}` : ""}
          </p>
        </div>
        <p className="num text-sm text-muted-foreground">
          {u.events.length} {u.events.length === 1 ? "evento registrado" : "eventos registrados"}
        </p>
      </section>

      <section aria-labelledby="t-hist" className="mt-6 rounded-xl border bg-card p-5 sm:p-6">
        <h2 id="t-hist" className="mb-6 text-lg font-semibold">
          Histórico de movimentações
        </h2>
        {u.events.length === 0 ? (
          <EstadoVazio icone={History} titulo="Sem movimentações" descricao="Esta unidade ainda não foi emprestada." />
        ) : (
          <ol className="relative flex flex-col gap-6 border-l pl-6">
            {u.events.map((e) => {
              const tipoCheck = e.tipo === "EMPRESTIMO_RETIRADO" ? "RETIRADA" : e.tipo === "EMPRESTIMO_DEVOLVIDO" ? "DEVOLUCAO" : null;
              const checks = tipoCheck ? (e.loan?.checks.filter((c) => c.tipo === tipoCheck) ?? []) : [];
              const naoConf = checks.filter((c) => !c.conforme);
              return (
                <li key={e.id} className="relative">
                  <span className={cn("absolute top-1.5 -left-[31px] size-3 rounded-full border-2 border-card ring-1 ring-border", COR[e.tipo] ?? "bg-outline")} aria-hidden />
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-semibold">
                      {TITULOS[e.tipo] ?? e.tipo}
                      {e.loan && (e.tipo === "EMPRESTIMO_RETIRADO" || e.tipo === "EMPRESTIMO_DEVOLVIDO") ? ` · ${e.loan.user.nome}` : ""}
                    </h3>
                    <span className="num shrink-0 text-xs text-muted-foreground">{formatarDataHora(e.criadoEm)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {e.descricao}. Por {e.ator.nome}.
                  </p>
                  {checks.length > 0 && (
                    <div className={cn("mt-3 rounded-lg border p-3 text-sm", naoConf.length ? "border-status-overdue-fg/30 bg-status-overdue/50" : "bg-surface-low")}>
                      <p className={cn("num font-medium", naoConf.length ? "text-status-overdue-fg" : "text-status-available-fg")}>
                        Checklist: {checks.length - naoConf.length} de {checks.length} conformes
                        {naoConf.length ? ` · ${naoConf.length} não conformidade(s)` : ""}
                      </p>
                      {naoConf.map((c) => (
                        <p key={c.id} className="mt-1">
                          {c.texto}: {c.observacao}
                        </p>
                      ))}
                    </div>
                  )}
                  {e.loan && (
                    <Link href={`/emprestimos/${e.loan.id}`} className="mt-2 inline-flex min-h-11 items-center text-xs font-medium text-primary hover:underline sm:min-h-0">
                      Ver empréstimo
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
