"use client";

import { useMemo, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BotaoEntrarFila } from "@/components/fila/botao-fila";
import { cn } from "@/lib/utils";
import {
  diaISO,
  disponibilidadePorDia,
  duracaoEmDias,
  formatarDia,
  formatarDiaCurto,
  livresNoPeriodo,
  nomeMes,
  parseDia,
  somarDias,
  validarPedido,
  type StatusEmprestimo,
} from "@/lib/domain";
import { solicitarEmprestimo } from "@/server/actions/emprestimos";

type Props = {
  equipmentId: string;
  hoje: string;
  dias: number;
  prazoMaximoDias: number;
  operacionais: number;
  ativosDoUsuario: number;
  emprestimos: { inicio: string; fim: string; status: StatusEmprestimo }[];
  minhaFila: { status: string; posicao: number } | null;
};

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

export function PedidoEquipamento(props: Props) {
  const router = useRouter();
  const hoje = parseDia(props.hoje) as Date;
  const ultimo = somarDias(hoje, props.dias - 1);
  const emprestimos = useMemo(
    () => props.emprestimos.map((e) => ({ inicio: parseDia(e.inicio) as Date, fim: parseDia(e.fim) as Date, status: e.status })),
    [props.emprestimos],
  );
  const livresPorDia = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of disponibilidadePorDia(props.operacionais, emprestimos, hoje, props.dias)) m.set(diaISO(d.dia), d.livres);
    return m;
    // hoje é derivado de props.hoje
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.operacionais, emprestimos, props.hoje, props.dias]);

  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [finalidade, setFinalidade] = useState("");
  const [foco, setFoco] = useState(props.hoje);
  const [pendente, iniciar] = useTransition();
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const gradeRef = useRef<HTMLDivElement>(null);

  const dInicio = parseDia(inicio);
  const dFim = parseDia(fim);
  const periodo = dInicio && dFim ? { inicio: dInicio, fim: dFim } : null;

  const falha = periodo
    ? validarPedido({
        periodo,
        prazoMaximoDias: props.prazoMaximoDias,
        hoje,
        ativosDoUsuario: props.ativosDoUsuario,
        unidadesOperacionais: props.operacionais,
        emprestimosDoEquipamento: emprestimos,
      })
    : null;
  const livresPeriodo = periodo ? livresNoPeriodo(props.operacionais, emprestimos, periodo) : null;
  const limiteAtingido = props.ativosDoUsuario >= 3;
  const podeEnviar = !!periodo && !falha && !pendente;
  const semDisponibilidade = falha?.codigo === "SEM_DISPONIBILIDADE" || props.operacionais === 0;

  function selecionar(iso: string) {
    setErroServidor(null);
    if (!inicio || (inicio && fim) || iso < inicio) {
      setInicio(iso);
      setFim("");
    } else {
      setFim(iso);
    }
  }

  function mover(e: KeyboardEvent<HTMLDivElement>) {
    const passos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const passo = passos[e.key];
    if (passo === undefined) return;
    e.preventDefault();
    const alvo = somarDias(parseDia(foco) as Date, passo);
    if (alvo < hoje || alvo > ultimo) return;
    const iso = diaISO(alvo);
    setFoco(iso);
    gradeRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${iso}"]`)?.focus();
  }

  function enviar() {
    if (!periodo) return;
    iniciar(async () => {
      const r = await solicitarEmprestimo({ equipmentId: props.equipmentId, inicio, fim, finalidade });
      if (r.ok) {
        toast.success("Pedido enviado. A TI vai analisar e você será avisado.");
        router.push(`/emprestimos/${r.data.id}`);
      } else {
        setErroServidor(r.error);
        toast.error(r.error);
      }
    });
  }

  // Meses que o calendário cobre
  const meses: Date[] = [];
  for (let m = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), 1)); m <= ultimo; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) {
    meses.push(m);
  }

  const resumo = periodo ? `${formatarDiaCurto(periodo.inicio)} – ${formatarDiaCurto(periodo.fim)} (${duracaoEmDias(periodo)} ${duracaoEmDias(periodo) === 1 ? "dia" : "dias"})` : null;
  const mensagem = erroServidor ?? falha?.mensagem ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      {/* Calendário */}
      <section aria-labelledby="titulo-calendario" className="rounded-xl border bg-card p-5 lg:p-6">
        <h2 id="titulo-calendario" className="text-lg font-semibold">
          Disponibilidade (próximos {props.dias} dias)
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Selecione a data de retirada e depois a de devolução.</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm border bg-card" aria-hidden /> Disponível
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-surface-high" aria-hidden /> <span className="line-through">Lotado</span>
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-primary" aria-hidden /> Selecionado
          </li>
        </ul>
        <div ref={gradeRef} onKeyDown={mover} className="mt-5 grid gap-6 sm:grid-cols-2">
          {meses.map((mes) => {
            const primeiroDiaSemana = mes.getUTCDay();
            const diasNoMes = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth() + 1, 0)).getUTCDate();
            return (
              <div key={mes.toISOString()}>
                <h3 className="mb-3 text-sm font-semibold">{nomeMes(mes)}</h3>
                <div role="group" aria-label={nomeMes(mes)} className="grid grid-cols-7 gap-1 text-center">
                  <>
                    {SEMANA.map((s, i) => (
                      <span key={i} className="pb-1 text-xs text-muted-foreground" aria-hidden>
                        {s}
                      </span>
                    ))}
                  </>
                  <>
                    {Array.from({ length: primeiroDiaSemana }, (_, i) => (
                      <span key={`v${i}`} aria-hidden />
                    ))}
                    {Array.from({ length: diasNoMes }, (_, i) => {
                      const dia = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth(), i + 1));
                      const iso = diaISO(dia);
                      const fora = dia < hoje || dia > ultimo;
                      const livres = livresPorDia.get(iso) ?? 0;
                      const lotado = !fora && livres <= 0;
                      const extremo = iso === inicio || iso === fim;
                      const noIntervalo = !!inicio && !!fim && iso > inicio && iso < fim;
                      const rotulo = `${formatarDia(dia)}, ${fora ? "fora do período" : lotado ? "lotado" : `${livres} ${livres === 1 ? "unidade livre" : "unidades livres"}`}`;
                      return (
                        <span key={iso}>
                          <button
                            type="button"
                            data-iso={iso}
                            disabled={fora}
                            tabIndex={iso === foco ? 0 : -1}
                            aria-label={rotulo}
                            aria-pressed={extremo || noIntervalo}
                            onClick={() => !lotado && selecionar(iso)}
                            onFocus={() => setFoco(iso)}
                            aria-disabled={lotado || undefined}
                            className={cn(
                              "num flex h-10 w-full items-center justify-center rounded-md border text-sm transition-colors",
                              fora && "border-transparent bg-surface-low text-muted-foreground/50",
                              !fora && !lotado && !extremo && !noIntervalo && "bg-card hover:border-primary",
                              lotado && "cursor-not-allowed border-transparent bg-surface-high text-muted-foreground line-through",
                              noIntervalo && !lotado && "border-transparent bg-accent text-accent-foreground",
                              noIntervalo && lotado && "bg-status-overdue text-status-overdue-fg",
                              extremo && "border-primary bg-primary font-semibold text-primary-foreground",
                            )}
                          >
                            {i + 1}
                          </button>
                        </span>
                      );
                    })}
                  </>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Formulário */}
      <section aria-labelledby="titulo-pedido" className="self-start rounded-xl border bg-card p-5 lg:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="titulo-pedido" className="text-lg font-semibold">
            Solicitar empréstimo
          </h2>
          {periodo && duracaoEmDias(periodo) > 0 && (
            <span className="num rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
              {duracaoEmDias(periodo)} {duracaoEmDias(periodo) === 1 ? "dia" : "dias"}
            </span>
          )}
        </div>

        {props.minhaFila?.status === "AVISADO" && (
          <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">Chegou sua vez na fila: faça o pedido para garantir a unidade.</p>
        )}
        {limiteAtingido && (
          <p className="mt-4 rounded-lg bg-status-requested px-3 py-2 text-sm text-status-requested-fg">
            Você já tem 3 empréstimos ativos. Conclua ou cancele um para pedir outro.
          </p>
        )}

        <form
          id="form-pedido"
          className="mt-5 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
          noValidate
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="inicio">Data de retirada</Label>
              <input
                id="inicio"
                type="date"
                required
                min={props.hoje}
                max={diaISO(ultimo)}
                value={inicio}
                onChange={(e) => {
                  setErroServidor(null);
                  setInicio(e.target.value);
                  if (fim && e.target.value > fim) setFim("");
                }}
                aria-describedby="validacao-pedido"
                className="num h-11 w-full min-w-0 rounded-md border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring dark:[color-scheme:dark]"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="fim">Data de devolução</Label>
              <input
                id="fim"
                type="date"
                required
                min={inicio || props.hoje}
                value={fim}
                onChange={(e) => {
                  setErroServidor(null);
                  setFim(e.target.value);
                }}
                aria-describedby="validacao-pedido"
                aria-invalid={!!falha || undefined}
                className="num h-11 w-full min-w-0 rounded-md border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive dark:[color-scheme:dark]"
              />
            </div>
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">Prazo máximo deste equipamento: {props.prazoMaximoDias} dias.</p>

          <div className="flex flex-col gap-2">
            <Label htmlFor="finalidade">Finalidade (opcional)</Label>
            <Textarea
              id="finalidade"
              value={finalidade}
              maxLength={300}
              onChange={(e) => setFinalidade(e.target.value)}
              placeholder="Ex.: testes da versão 3.2 no iOS"
              className="min-h-20"
            />
          </div>

          <div id="validacao-pedido" aria-live="polite" className="min-h-5 text-sm">
            {mensagem ? (
              <p className="flex items-start gap-2 text-destructive">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {mensagem}
              </p>
            ) : periodo && livresPeriodo !== null ? (
              <p className="num flex items-start gap-2 text-primary">
                <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                {livresPeriodo} {livresPeriodo === 1 ? "unidade livre" : "unidades livres"} no período.
              </p>
            ) : (
              <p className="text-muted-foreground">Escolha as datas para ver a disponibilidade.</p>
            )}
          </div>

          <Button type="submit" size="lg" disabled={!podeEnviar} className="hidden lg:inline-flex">
            {pendente && <Loader2 className="animate-spin" aria-hidden />}
            Solicitar empréstimo
          </Button>

          {semDisponibilidade && !props.minhaFila && (
            <div className="rounded-lg border border-dashed p-4">
              <p className="text-sm">Sem unidades para essas datas? Entre na lista de espera e avisamos quando uma for liberada.</p>
              <BotaoEntrarFila equipmentId={props.equipmentId} className="mt-3 w-full" />
            </div>
          )}
          {props.minhaFila && props.minhaFila.status === "AGUARDANDO" && (
            <p className="num text-sm text-muted-foreground">Você está na lista de espera ({props.minhaFila.posicao}º lugar).</p>
          )}
        </form>
      </section>

      {/* Barra fixa no mobile, acima das abas */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 border-t bg-background px-4 py-3 lg:hidden">
        <div className="min-w-0 text-sm">
          <p className="num truncate font-medium">{resumo ?? "Escolha as datas"}</p>
          {periodo && livresPeriodo !== null && !falha ? (
            <p className="num text-xs text-primary">{livresPeriodo} livres no período</p>
          ) : falha ? (
            <p className="truncate text-xs text-destructive">{falha.mensagem}</p>
          ) : null}
        </div>
        <Button type="submit" form="form-pedido" disabled={!podeEnviar} className="h-11 shrink-0">
          {pendente && <Loader2 className="animate-spin" aria-hidden />}
          Solicitar
        </Button>
      </div>
    </div>
  );
}
