import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch, ShieldAlert } from "lucide-react";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { CardEquipamento } from "@/components/catalogo/card-equipamento";
import { FiltrosCatalogo } from "@/components/catalogo/filtros-catalogo";
import { Button } from "@/components/ui/button";
import { listarCatalogo, listarCategorias } from "@/server/consultas/catalogo";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Catálogo" };

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function CatalogoPage(props: PageProps<"/catalogo">) {
  const usuario = await getUsuario();
  const sp = await props.searchParams;
  const filtros = { q: texto(sp.q), categoria: texto(sp.categoria), disponiveis: sp.disponiveis === "1" };
  const [categorias, itens] = await Promise.all([listarCategorias(), listarCatalogo(filtros, usuario.id)]);
  const filtrando = !!(filtros.q || filtros.categoria || filtros.disponiveis);

  return (
    <>
      <CabecalhoPagina titulo="Catálogo" descricao="Encontre e solicite equipamentos da TI" />
      {sp.acesso === "negado" && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border bg-status-requested px-4 py-3 text-sm text-status-requested-fg">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />A área de gestão é exclusiva da equipe de TI.
        </div>
      )}
      <FiltrosCatalogo key={`${filtros.categoria}-${filtros.disponiveis}`} categorias={categorias} {...filtros} />
      <p className="num mt-6 mb-4 text-xs text-muted-foreground" aria-live="polite">
        {itens.length === 1 ? "1 equipamento encontrado" : `${itens.length} equipamentos encontrados`}
      </p>
      {itens.length === 0 ? (
        <EstadoVazio
          icone={PackageSearch}
          titulo="Nenhum equipamento encontrado"
          descricao={filtrando ? "Tente outro termo ou remova os filtros." : "O acervo ainda não tem equipamentos ativos."}
          acao={
            filtrando ? (
              <Button variant="outline" render={<Link href="/catalogo" />} nativeButton={false}>
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {itens.map((item) => (
            <li key={item.id} className="flex">
              <CardEquipamento item={item} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
