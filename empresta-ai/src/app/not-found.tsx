import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="num text-sm font-medium text-primary">404</p>
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Página não encontrada</h1>
      <p className="max-w-sm text-sm text-muted-foreground">O endereço pode ter mudado ou o registro foi removido.</p>
      <Button render={<Link href="/" />} nativeButton={false}>
        Ir para o início
      </Button>
    </main>
  );
}
