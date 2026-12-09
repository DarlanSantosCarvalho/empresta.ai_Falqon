import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { EquipamentoImagem } from "@/components/equipamentos/equipamento-imagem";
import { Avatar } from "./avatar";
import type { StatusVisual } from "@/lib/status";

export function CabecalhoConferencia({
  titulo,
  subtitulo,
  equipamento,
  categoria,
  patrimonio,
  status,
  statusExtra,
  colaborador,
  departamento,
  campos,
}: {
  titulo: string;
  subtitulo: string;
  equipamento: string;
  categoria: string;
  patrimonio: string;
  status: StatusVisual;
  statusExtra?: ReactNode;
  colaborador: string;
  departamento: string;
  campos: [string, ReactNode][];
}) {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Link href="/gestor/movimentacoes" aria-label="Voltar para retiradas e devoluções" className="flex size-11 items-center justify-center rounded-md hover:bg-secondary">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <div>
          <h1 className="text-[22px] leading-7 font-semibold lg:text-[28px] lg:leading-9">{titulo}</h1>
          <p className="text-sm text-muted-foreground">{subtitulo}</p>
        </div>
      </div>
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <EquipamentoImagem url={null} alt="" categoria={categoria} className="size-14 shrink-0 rounded-lg border [&_svg]:size-6" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">{patrimonio}</span>
                <StatusBadge status={status} />
                {statusExtra}
              </div>
              <p className="mt-1 truncate text-lg font-semibold">{equipamento}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Avatar nome={colaborador} />
            <div>
              <p className="text-sm font-medium">{colaborador}</p>
              <p className="text-xs text-muted-foreground">{departamento}</p>
            </div>
          </div>
        </div>
        <dl className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-3">
          {campos.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="num text-sm font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
