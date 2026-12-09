import type { Metadata } from "next";
import { Suspense } from "react";
import { Laptop } from "lucide-react";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-low px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Laptop className="size-5" aria-hidden />
          </span>
          <span className="text-lg font-semibold tracking-tight">Empresta.ai</span>
        </div>
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Entrar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Use seu e-mail corporativo para acessar os equipamentos da TI.</p>
        <div className="mt-8 rounded-xl border bg-card p-6">
          <Suspense>
            <FormLogin searchParams={props.searchParams} />
          </Suspense>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Ambiente de demonstração: <span className="font-mono">gestor@empresta.ai</span> ou{" "}
          <span className="font-mono">ana@empresta.ai</span>, senha <span className="font-mono">empresta123</span>.
        </p>
      </div>
    </main>
  );
}
