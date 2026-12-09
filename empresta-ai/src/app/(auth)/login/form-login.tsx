"use client";

import { use, useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { entrar, type EstadoLogin } from "@/server/actions/auth";

export function FormLogin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = use(searchParams);
  const de = typeof params.de === "string" ? params.de : "";
  const [estado, acao, pendente] = useActionState<EstadoLogin, FormData>(entrar, {});

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="de" value={de} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required defaultValue={estado.email} className="h-11" aria-invalid={!!estado.erro || undefined} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="senha">Senha</Label>
        <Input id="senha" name="senha" type="password" autoComplete="current-password" required className="h-11" aria-invalid={!!estado.erro || undefined} />
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-destructive">
        {estado.erro}
      </p>
      <Button type="submit" className="h-11 text-sm" disabled={pendente}>
        {pendente && <Loader2 className="animate-spin" aria-hidden />}
        Entrar
      </Button>
    </form>
  );
}
