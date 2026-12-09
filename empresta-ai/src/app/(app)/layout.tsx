import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getUsuario } from "@/server/sessao";
import { contadoresDoShell } from "@/server/services/shell";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellCarregando />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const usuario = await getUsuario();
  const contadores = await contadoresDoShell(usuario.id, usuario.papel === "GESTOR");
  return (
    <AppShell usuario={{ nome: usuario.nome, email: usuario.email, papel: usuario.papel }} contadores={contadores}>
      {children}
    </AppShell>
  );
}

function ShellCarregando() {
  return (
    <div className="min-h-dvh lg:pl-60" aria-busy="true" aria-label="Carregando">
      <div className="fixed inset-y-0 left-0 hidden w-60 border-r bg-sidebar lg:block" />
      <div className="flex h-14 items-center border-b px-4 lg:h-16 lg:px-8">
        <Skeleton className="h-10 w-64" />
      </div>
      <div className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-8">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="mt-3 h-5 w-72" />
      </div>
    </div>
  );
}
