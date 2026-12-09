import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvisoConferencia } from "@/components/gestor/aviso-conferencia";
import { CabecalhoConferencia } from "@/components/gestor/cabecalho-conferencia";
import { ChecklistConferencia } from "@/components/gestor/checklist-conferencia";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { diasDeAtraso, diaNoFuso, formatarDiaCurto, hoje as hojeNoFuso, statusVisual } from "@/lib/domain";
import { emprestimoParaConferencia } from "@/server/consultas/gestor";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Registrar devolução" };

export default async function DevolucaoPage(props: PageProps<"/gestor/emprestimos/[id]/devolucao">) {
  await exigirGestor();
  const { id } = await props.params;
  const loan = await emprestimoParaConferencia(id);
  if (!loan || !loan.unit) notFound();
  const hoje = hojeNoFuso();
  const visual = statusVisual(loan, hoje);
  const atraso = diasDeAtraso(loan, hoje);
  const saida = Object.fromEntries(loan.checks.filter((c) => c.tipo === "RETIRADA").map((c) => [c.ordem, { conforme: c.conforme, observacao: c.observacao }]));
  const retirada = loan.retiradoEm ? formatarDiaCurto(diaNoFuso(loan.retiradoEm)) : undefined;

  return (
    <div className="mx-auto max-w-5xl">
      <CabecalhoConferencia
        titulo="Registrar devolução"
        subtitulo="Balcão de TI · Conferência de estado"
        equipamento={loan.equipment.nome}
        categoria={loan.equipment.category.slug}
        patrimonio={loan.unit.patrimonio}
        status={visual}
        statusExtra={atraso > 0 ? <span className="num text-xs text-status-overdue-fg">há {atraso} {atraso === 1 ? "dia" : "dias"}</span> : undefined}
        colaborador={loan.user.nome}
        departamento={loan.user.departamento}
        campos={[
          ["Número de série", <span key="s" className="font-mono">{loan.unit.numeroSerie}</span>],
          ["Período do empréstimo", periodoTexto(loan.dataInicio, loan.dataFim)],
          ["Retirado em", retirada ?? "—"],
        ]}
      />
      {loan.status !== "RETIRADO" ? (
        <AvisoConferencia
          mensagem={loan.status === "DEVOLVIDO" ? "A devolução deste empréstimo já foi registrada." : "Só é possível registrar a devolução de empréstimos retirados."}
          loanId={loan.id}
        />
      ) : (
        <ChecklistConferencia
          modo="DEVOLUCAO"
          loanId={loan.id}
          colaborador={loan.user.nome}
          dataRetirada={retirada}
          saida={saida}
          itens={loan.equipment.category.checklistItems.map((i) => ({ id: i.id, texto: i.texto, ordem: i.ordem }))}
        />
      )}
    </div>
  );
}
