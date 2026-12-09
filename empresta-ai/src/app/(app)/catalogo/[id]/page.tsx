import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { Disponibilidade } from "@/components/catalogo/card-equipamento";
import { PedidoEquipamento } from "@/components/catalogo/pedido-equipamento";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { DIAS_CALENDARIO, detalheEquipamento } from "@/server/consultas/catalogo";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Equipamento" };

export default async function EquipamentoPage(props: PageProps<"/catalogo/[id]">) {
  const usuario = await getUsuario();
  const { id } = await props.params;
  const e = await detalheEquipamento(id, usuario.id);
  if (!e) notFound();
  const specs = Object.entries(e.especificacoes);

  return (
    <div className="pb-20 lg:pb-0">
      <nav aria-label="Trilha" className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <Link href="/catalogo" className="flex min-h-11 items-center gap-1.5 rounded-sm hover:text-foreground lg:min-h-0">
          <ArrowLeft className="size-4" aria-hidden /> Catálogo
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/catalogo?categoria=${e.categoria.slug}`} className="rounded-sm hover:text-foreground">
          {e.categoria.nome}
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="font-medium text-foreground">
          {e.nome}
        </span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
        <EquipamentoImagem url={e.imagemUrl} alt={e.nome} categoria={e.categoria.slug} className="aspect-[16/10] w-full rounded-xl border" />
        <div className="flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs text-muted-foreground">{e.categoria.nome}</span>
              <span className="num rounded-full bg-secondary px-3 py-1 text-xs text-muted-foreground">Até {e.prazoMaximoDias} dias</span>
              <span className="rounded-full bg-secondary px-3 py-1">
                <Disponibilidade livres={e.livresHoje} total={e.total} fila={e.fila} />
              </span>
            </div>
            <h1 className="mt-3 text-[28px] leading-9 font-semibold tracking-tight lg:text-[32px] lg:leading-10">{e.nome}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{e.marca}</p>
            {e.descricao && <p className="mt-3 text-sm leading-6 text-muted-foreground lg:text-base">{e.descricao}</p>}
          </div>

          {specs.length > 0 && (
            <section aria-labelledby="titulo-specs" className="rounded-xl border bg-card p-5">
              <h2 id="titulo-specs" className="text-base font-semibold">
                Especificações técnicas
              </h2>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {specs.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="text-sm font-medium">{v}</dd>
                  </div>
                ))}
                {e.patrimonios.length > 0 && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Patrimônios</dt>
                    <dd className="font-mono text-xs leading-5">{e.patrimonios.join(" · ")}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <section aria-labelledby="titulo-conferencia" className="flex gap-3 rounded-xl border bg-surface-low p-5">
            <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <h2 id="titulo-conferencia" className="text-sm font-semibold">
                Conferido na retirada e na devolução
              </h2>
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">
                {e.checklist.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>

      <div className="mt-8">
        <PedidoEquipamento
          equipmentId={e.id}
          hoje={e.hoje}
          dias={DIAS_CALENDARIO}
          prazoMaximoDias={e.prazoMaximoDias}
          operacionais={e.operacionais}
          ativosDoUsuario={e.ativosDoUsuario}
          emprestimos={e.emprestimos}
          minhaFila={e.minhaFila}
        />
      </div>
    </div>
  );
}
