"use client";

import { ConfirmarAcao } from "@/components/comum/confirmar-acao";
import { Button } from "@/components/ui/button";
import { cancelarEmprestimo } from "@/server/actions/emprestimos";

export function BotaoCancelarPedido({ loanId, equipamento }: { loanId: string; equipamento: string }) {
  return (
    <ConfirmarAcao
      gatilho={<Button variant="outline" className="h-11">Cancelar pedido</Button>}
      titulo="Cancelar pedido?"
      descricao={`O pedido de ${equipamento} será cancelado e a reserva liberada para outras pessoas.`}
      confirmar="Cancelar pedido"
      destrutivo
      sucesso="Pedido cancelado."
      acao={() => cancelarEmprestimo({ id: loanId })}
    />
  );
}
