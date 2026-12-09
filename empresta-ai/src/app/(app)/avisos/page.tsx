import type { Metadata } from "next";
import { BellOff } from "lucide-react";
import { formatDistanceStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CabecalhoPagina } from "@/components/comum/cabecalho-pagina";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { ListaAvisos, MarcarTodos } from "@/components/avisos/lista-avisos";
import { meusAvisos } from "@/server/consultas/fila-avisos";
import { getUsuario } from "@/server/sessao";

export const metadata: Metadata = { title: "Avisos" };

export default async function AvisosPage() {
  const usuario = await getUsuario();
  const avisos = await meusAvisos(usuario.id);
  const agora = new Date();
  const naoLidos = avisos.filter((a) => !a.lida).length;
  return (
    <>
      <CabecalhoPagina
        titulo="Avisos"
        descricao="Atualizações sobre aprovações, filas e devoluções."
        acoes={avisos.length > 0 ? <MarcarTodos desabilitado={naoLidos === 0} /> : undefined}
      />
      {avisos.length === 0 ? (
        <EstadoVazio icone={BellOff} titulo="Nenhum aviso por aqui" descricao="Você será avisado quando um pedido for aprovado ou chegar sua vez na fila." />
      ) : (
        <ListaAvisos
          avisos={avisos.map((a) => ({
            id: a.id,
            tipo: a.tipo,
            titulo: a.titulo,
            mensagem: a.mensagem,
            link: a.link,
            lida: a.lida,
            quando: `Há ${formatDistanceStrict(a.criadoEm, agora, { locale: ptBR })}`,
          }))}
        />
      )}
    </>
  );
}
