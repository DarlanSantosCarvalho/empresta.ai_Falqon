import type { Metadata } from "next";
import Link from "next/link";
import { Clock } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { BotaoSairFila } from "@/components/fila/botao-fila";
import { Button } from "@/components/ui/button";
import { formatarDia, diaNoFuso } from "@/lib/domain";
import { minhasFilas } from "@/server/consultas/fila-avisos";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Lista de espera" };

export default async function FilaPage() {
  const usuario = await getUsuario();
  const filas = await minhasFilas(usuario.id);
  return (
    <>
      <CabecalhoPagina titulo="Lista de espera" descricao="Acompanhe sua posição nas filas de equipamentos indisponíveis." />
      {filas.length === 0 ? (
        <EstadoVazio
          icone={Clock}
          titulo="Você não está em nenhuma fila"
          descricao="Quando um equipamento estiver indisponível, entre na fila pelo catálogo e avisamos quando chegar sua vez."
          acao={
            <Button render={<Link href="/catalogo" />} nativeButton={false}>
              Explorar catálogo
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {filas.map((f) => (
            <li key={f.id} className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 gap-4">
                <EquipamentoImagem url={f.equipamento.imagemUrl} alt="" categoria={f.equipamento.categoria.slug} className="size-16 shrink-0 rounded-lg border [&_svg]:size-7" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{f.equipamento.categoria.nome}</span>
                    {f.status === "AVISADO" ? (
                      <span className="rounded-full bg-status-checked-out px-2 py-0.5 text-xs font-medium text-status-checked-out-fg">Chegou sua vez</span>
                    ) : (
                      <span className="num rounded-full bg-status-requested px-2 py-0.5 text-xs font-medium text-status-requested-fg">
                        Você é o {f.posicao}º da fila
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 truncate text-base font-semibold">
                    <Link href={`/catalogo/${f.equipamento.id}`} className="rounded-sm hover:underline">
                      {f.equipamento.nome}
                    </Link>
                  </h2>
                  <p className="num text-xs text-muted-foreground">
                    Entrou na fila em {formatarDia(diaNoFuso(f.criadoEm))} · {f.tamanho} {f.tamanho === 1 ? "pessoa" : "pessoas"} na fila
                  </p>
                </div>
              </div>
              <div className="flex gap-2 sm:shrink-0">
                {f.status === "AVISADO" && (
                  <Button className="h-10 flex-1 sm:flex-none" render={<Link href={`/catalogo/${f.equipamento.id}`} />} nativeButton={false}>
                    Solicitar agora
                  </Button>
                )}
                <BotaoSairFila entradaId={f.id} className="flex-1 sm:flex-none" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
