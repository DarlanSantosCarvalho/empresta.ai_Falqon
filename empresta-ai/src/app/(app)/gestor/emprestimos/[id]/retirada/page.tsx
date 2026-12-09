import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvisoConferencia } from "@/components/gestor/aviso-conferencia";
import { CabecalhoConferencia } from "@/components/gestor/cabecalho-conferencia";
import { ChecklistConferencia } from "@/components/gestor/checklist-conferencia";
import { periodoTexto } from "@/components/emprestimos/card-emprestimo";
import { duracaoEmDias, formatarDia, hoje as hojeNoFuso, podeRetirar, statusVisual } from "@/lib/domain";
import { emprestimoParaConferencia } from "@/server/consultas/gestor";
import { exigirGestor } from "@/server/sessao";

export const metadata: Metadata = { title: "Registrar retirada" };

export default async function RetiradaPage(props: PageProps<"/gestor/emprestimos/[id]/retirada">) {
  await exigirGestor();
  const { id } = await props.params;
  const loan = await emprestimoParaConferencia(id);
  if (!loan || !loan.unit) notFound();
  const hoje = hojeNoFuso();
  const dias = duracaoEmDias({ inicio: loan.dataInicio, fim: loan.dataFim });
  const unidadeOk = loan.unit.status === "DISPONIVEL" || loan.unit.status === "EMPRESTADA";

  let bloqueio: string | null = null;
  if (loan.status !== "APROVADO") bloqueio = loan.status === "RETIRADO" ? "A retirada deste empréstimo já foi registrada." : "Só é possível registrar a retirada de empréstimos aprovados.";
  else if (!podeRetirar(loan, hoje)) bloqueio = `A retirada só pode ser registrada a partir de ${formatarDia(loan.dataInicio)}.`;
  else if (!unidadeOk) bloqueio = `A unidade ${loan.unit.patrimonio} está em manutenção. Conclua a manutenção no inventário antes de entregar.`;

  return (
    <div className="mx-auto max-w-4xl">
      <CabecalhoConferencia
        titulo="Registrar retirada"
        subtitulo="Balcão de TI · Entrega de equipamento"
        equipamento={loan.equipment.nome}
        categoria={loan.equipment.category.slug}
        patrimonio={loan.unit.patrimonio}
        status={statusVisual(loan, hoje)}
        colaborador={loan.user.nome}
        departamento={loan.user.departamento}
        campos={[
          ["Número de série", <span key="s" className="font-mono">{loan.unit.numeroSerie}</span>],
          ["Período do empréstimo", periodoTexto(loan.dataInicio, loan.dataFim)],
          ["Duração prevista", `${dias} ${dias === 1 ? "dia" : "dias"}`],
        ]}
      />
      {bloqueio ? (
        <AvisoConferencia mensagem={bloqueio} loanId={loan.id} />
      ) : (
        <ChecklistConferencia
          modo="RETIRADA"
          loanId={loan.id}
          colaborador={loan.user.nome}
          itens={loan.equipment.category.checklistItems.map((i) => ({ id: i.id, texto: i.texto, ordem: i.ordem }))}
        />
      )}
    </div>
  );
}
