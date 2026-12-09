import Link from "next/link";
import { PackageX } from "lucide-react";
import { EstadoVazio } from "@/components/comum/estado-vazio";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <EstadoVazio
      icone={PackageX}
      titulo="Equipamento não encontrado"
      descricao="Ele pode ter sido removido do catálogo."
      acao={
        <Button render={<Link href="/catalogo" />} nativeButton={false}>
          Voltar ao catálogo
        </Button>
      }
    />
  );
}
