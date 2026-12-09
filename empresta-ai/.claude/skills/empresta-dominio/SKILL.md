---
name: empresta-dominio
description: Regras de negócio do Empresta.ai (empréstimos, disponibilidade, conflito de datas, lista de espera, checklist de retirada e devolução, status de unidade). Use ao criar ou alterar services, actions, schema ou testes que envolvam esses fluxos.
---

# Domínio do Empresta.ai

Regras completas em `docs/escopo.md` §3–§5. Este arquivo diz **como implementar**.

## Onde cada coisa mora
- `src/lib/domain/` — funções puras, sem I/O. Recebem dados, devolvem resultado ou erro tipado.
- `src/server/services/` — buscam dados com Prisma, chamam o domínio, gravam em transação, criam `Event` e `Notification`.
- `src/server/actions/` — autenticação + papel → `safeParse` Zod → service → `revalidatePath`.

## Funções de domínio esperadas
```ts
periodosSobrepoem(a: Periodo, b: Periodo): boolean            // R4, datas inclusivas
validarPeriodo(p: Periodo, prazoMaximoDias: number, hoje: Date) // R1
capacidadeNoPeriodo(unidadesOperacionais: number, emprestimosSobrepostos: number): number // R3
disponibilidadePorDia(...)                                     // calendário de 60 dias
podeTransicionar(de: StatusEmprestimo, acao: Acao): boolean    // máquina de estados §3
escolherUnidadeLivre(unidades, emprestimosAtivos, periodo)     // R5
resultadoChecklist(respostas): { completo, naoConformidades, statusUnidade }  // R8
proximoDaFila(entradas): WaitlistEntry | null                  // R9
```
Erros de domínio são um union de códigos (`'PERIODO_INVALIDO' | 'LIMITE_ATINGIDO' | 'SEM_DISPONIBILIDADE' | 'TRANSICAO_INVALIDA' | 'CHECKLIST_INCOMPLETO' | ...`) mapeados para mensagens em pt-BR num único lugar.

## Datas
- Trabalhe com **datas sem hora**. Normalize para início do dia em `America/Bahia` ao receber do cliente e ao calcular "hoje".
- Duração = `differenceInCalendarDays(fim, inicio) + 1`.

## Concorrência
Aprovação e criação de pedido fazem **leitura + verificação + escrita dentro de `prisma.$transaction`**. Na aprovação, reconsulte os empréstimos da unidade dentro da transação antes de gravar. SQLite serializa escritas; não use locks manuais.

## Efeitos colaterais obrigatórios
| Ação | Unidade | Evento | Notificação | Fila |
|---|---|---|---|---|
| Aprovar | — | sim | colaborador | — |
| Recusar | — | sim | colaborador (com motivo) | avisa próximo |
| Cancelar | — | sim | — | avisa próximo |
| Retirar | `EMPRESTADA` | sim | — | — |
| Devolver conforme | `DISPONIVEL` | sim | — | avisa próximo |
| Devolver com pendência | `MANUTENCAO` | sim | colaborador | — |
| Concluir manutenção | `DISPONIVEL` | sim | — | avisa próximo |
| Pedido criado por quem estava na fila | — | — | — | entrada → `ATENDIDO` |

## Testes (Vitest)
Cubra cada função de `lib/domain` com casos de borda: períodos que se tocam no mesmo dia, período de 1 dia, exatamente o prazo máximo, limite de 3, transições proibidas, checklist com item sem resposta, não conforme sem observação, fila vazia. Testes nomeados em português (`it('bloqueia período acima do prazo máximo')`).
