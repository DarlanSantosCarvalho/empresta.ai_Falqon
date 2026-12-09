"use client";

import { useState, useTransition, type ReactElement } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { concluirManutencaoAction, darBaixaAction, salvarEquipamentoAction, salvarUnidadeAction } from "@/server/actions/inventario";
import type { Resultado } from "@/server/actions/resultado";

const campo = "h-11";
const select =
  "h-11 w-full rounded-md border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring dark:[color-scheme:dark]";

function DialogoFormulario({
  gatilho,
  titulo,
  descricao,
  enviar,
  sucesso,
  children,
  rotuloEnviar = "Salvar",
}: {
  gatilho: ReactElement;
  titulo: string;
  descricao?: string;
  enviar: (form: FormData) => Promise<Resultado<unknown>>;
  sucesso: string;
  children: React.ReactNode;
  rotuloEnviar?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  return (
    <Dialog open={aberto} onOpenChange={(v) => (setAberto(v), setErro(null))}>
      <DialogTrigger render={gatilho} />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            iniciar(async () => {
              const r = await enviar(fd);
              if (r.ok) {
                toast.success(sucesso);
                setAberto(false);
              } else setErro(r.error);
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            {descricao && <DialogDescription>{descricao}</DialogDescription>}
          </DialogHeader>
          {children}
          <p aria-live="polite" className="min-h-5 text-sm text-destructive">
            {erro}
          </p>
          <DialogFooter>
            <Button type="submit" className="h-11" disabled={pendente}>
              {pendente && <Loader2 className="animate-spin" aria-hidden />}
              {rotuloEnviar}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Campo({ id, rotulo, children, ajuda }: { id: string; rotulo: string; children: React.ReactNode; ajuda?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
    </div>
  );
}

type Equip = {
  id: string;
  nome: string;
  marca: string;
  descricao: string;
  imagemUrl: string | null;
  prazoMaximoDias: number;
  ativo: boolean;
  categoria: { id: string };
  especificacoes: Record<string, string>;
};

function lerSpecs(texto: string) {
  return Object.fromEntries(
    texto
      .split("\n")
      .map((l) => l.split(":"))
      .filter((p) => p.length >= 2 && p[0].trim())
      .map(([k, ...v]) => [k.trim(), v.join(":").trim()]),
  );
}

export function FormEquipamento({ gatilho, categorias, equipamento }: { gatilho: ReactElement; categorias: { id: string; nome: string }[]; equipamento?: Equip }) {
  const e = equipamento;
  const p = e?.id ?? "novo";
  return (
    <DialogoFormulario
      gatilho={gatilho}
      titulo={e ? "Editar equipamento" : "Novo equipamento"}
      descricao="O modelo aparece no catálogo; as unidades físicas são cadastradas depois."
      sucesso={e ? "Equipamento atualizado." : "Equipamento criado."}
      enviar={(fd) =>
        salvarEquipamentoAction({
          id: e?.id ?? null,
          categoryId: fd.get("categoryId"),
          nome: fd.get("nome"),
          marca: fd.get("marca"),
          descricao: fd.get("descricao"),
          imagemUrl: fd.get("imagemUrl"),
          prazoMaximoDias: fd.get("prazo"),
          especificacoes: lerSpecs(String(fd.get("specs") ?? "")),
          ativo: fd.get("ativo") === "on",
        })
      }
    >
      <Campo id={`nome-${p}`} rotulo="Nome do modelo">
        <Input id={`nome-${p}`} name="nome" required defaultValue={e?.nome} className={campo} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id={`marca-${p}`} rotulo="Marca">
          <Input id={`marca-${p}`} name="marca" required defaultValue={e?.marca} className={campo} />
        </Campo>
        <Campo id={`cat-${p}`} rotulo="Categoria">
          <select id={`cat-${p}`} name="categoryId" required defaultValue={e?.categoria.id ?? categorias[0]?.id} className={select}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo id={`prazo-${p}`} rotulo="Prazo máximo (dias)">
        <Input id={`prazo-${p}`} name="prazo" type="number" min={1} max={365} required defaultValue={e?.prazoMaximoDias ?? 15} className={campo} />
      </Campo>
      <Campo id={`desc-${p}`} rotulo="Descrição">
        <Textarea id={`desc-${p}`} name="descricao" maxLength={500} defaultValue={e?.descricao} />
      </Campo>
      <Campo id={`specs-${p}`} rotulo="Especificações" ajuda="Uma por linha, no formato Nome: valor.">
        <Textarea
          id={`specs-${p}`}
          name="specs"
          className="min-h-24 font-mono text-xs"
          defaultValue={e ? Object.entries(e.especificacoes).map(([k, v]) => `${k}: ${v}`).join("\n") : ""}
          placeholder={"Processador: Apple M3\nMemória: 16 GB"}
        />
      </Campo>
      <Campo id={`img-${p}`} rotulo="URL da imagem (opcional)">
        <Input id={`img-${p}`} name="imagemUrl" type="url" defaultValue={e?.imagemUrl ?? ""} placeholder="https://…" className={campo} />
      </Campo>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input type="checkbox" name="ativo" defaultChecked={e?.ativo ?? true} className="size-5 accent-[var(--primary)]" />
        Visível no catálogo
      </label>
    </DialogoFormulario>
  );
}

type Unid = { id: string; patrimonio: string; numeroSerie: string; conservacao: string; observacoes: string | null };

export function FormUnidade({ gatilho, equipmentId, equipamento, unidade }: { gatilho: ReactElement; equipmentId: string; equipamento: string; unidade?: Unid }) {
  const u = unidade;
  const p = u?.id ?? `nova-${equipmentId}`;
  return (
    <DialogoFormulario
      gatilho={gatilho}
      titulo={u ? `Editar ${u.patrimonio}` : "Nova unidade"}
      descricao={equipamento}
      sucesso={u ? "Unidade atualizada." : "Unidade incluída no acervo."}
      enviar={(fd) =>
        salvarUnidadeAction({
          id: u?.id ?? null,
          equipmentId,
          patrimonio: fd.get("patrimonio"),
          numeroSerie: fd.get("numeroSerie"),
          conservacao: fd.get("conservacao"),
          observacoes: fd.get("observacoes"),
        })
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id={`pat-${p}`} rotulo="Patrimônio">
          <Input id={`pat-${p}`} name="patrimonio" required defaultValue={u?.patrimonio} placeholder="PAT-00000" className={`${campo} font-mono uppercase`} />
        </Campo>
        <Campo id={`ns-${p}`} rotulo="Número de série">
          <Input id={`ns-${p}`} name="numeroSerie" required defaultValue={u?.numeroSerie} className={`${campo} font-mono`} />
        </Campo>
      </div>
      <Campo id={`cons-${p}`} rotulo="Conservação">
        <select id={`cons-${p}`} name="conservacao" defaultValue={u?.conservacao ?? "Novo"} className={select}>
          {["Novo", "Bom", "Regular", "Ruim"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Campo>
      <Campo id={`obs-${p}`} rotulo="Observações">
        <Textarea id={`obs-${p}`} name="observacoes" maxLength={300} defaultValue={u?.observacoes ?? ""} />
      </Campo>
    </DialogoFormulario>
  );
}

export function FormManutencao({ gatilho, unidade }: { gatilho: ReactElement; unidade: { id: string; patrimonio: string } }) {
  return (
    <DialogoFormulario
      gatilho={gatilho}
      titulo="Concluir manutenção"
      descricao={`${unidade.patrimonio} volta a ficar disponível e o primeiro da fila será avisado.`}
      sucesso="Manutenção concluída. Unidade disponível."
      rotuloEnviar="Concluir manutenção"
      enviar={(fd) => concluirManutencaoAction({ id: unidade.id, observacao: fd.get("observacao") })}
    >
      <Campo id={`man-${unidade.id}`} rotulo="O que foi feito (opcional)">
        <Textarea id={`man-${unidade.id}`} name="observacao" maxLength={300} placeholder="Ex.: tela substituída pela assistência" />
      </Campo>
    </DialogoFormulario>
  );
}

export function FormBaixa({ gatilho, unidade }: { gatilho: ReactElement; unidade: { id: string; patrimonio: string } }) {
  return (
    <DialogoFormulario
      gatilho={gatilho}
      titulo={`Dar baixa em ${unidade.patrimonio}?`}
      descricao="A unidade sai do acervo e não poderá mais ser emprestada. Essa ação não pode ser desfeita pela interface."
      sucesso="Baixa registrada."
      rotuloEnviar="Dar baixa"
      enviar={(fd) => darBaixaAction({ id: unidade.id, motivo: fd.get("motivo") })}
    >
      <Campo id={`baixa-${unidade.id}`} rotulo="Motivo da baixa">
        <Textarea id={`baixa-${unidade.id}`} name="motivo" required minLength={3} maxLength={300} placeholder="Ex.: placa-mãe sem reparo" />
      </Campo>
    </DialogoFormulario>
  );
}
