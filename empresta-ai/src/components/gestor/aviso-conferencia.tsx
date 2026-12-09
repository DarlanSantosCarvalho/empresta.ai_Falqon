import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AvisoConferencia({ mensagem, loanId }: { mensagem: string; loanId: string }) {
  return (
    <div role="status" className="mt-8 flex flex-col items-start gap-4 rounded-xl border bg-card p-6">
      <p className="flex items-start gap-2 text-sm">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        {mensagem}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" render={<Link href={`/emprestimos/${loanId}`} />} nativeButton={false}>
          Ver empréstimo
        </Button>
        <Button variant="outline" render={<Link href="/gestor/movimentacoes" />} nativeButton={false}>
          Voltar
        </Button>
      </div>
    </div>
  );
}
