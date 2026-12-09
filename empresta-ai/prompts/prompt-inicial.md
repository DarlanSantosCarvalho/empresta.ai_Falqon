Implemente o **Empresta.ai**, sistema de comodato de equipamentos de TI, a partir do boilerplate deste repositório.

## Contexto
- Especificação completa: `docs/escopo.md`. Leia uma vez antes de começar; ela é a fonte da verdade.
- Convenções do projeto: `CLAUDE.md`.
- Skills: `empresta-dominio` (regras de negócio) e `empresta-ui` (interface). Use a correspondente em cada etapa.
- Referência visual: `docs/design/`. Abra apenas a imagem da tela que estiver implementando.

## Como trabalhar
- Execute as fases abaixo em ordem, de forma autônoma. Só me pergunte se estiver realmente bloqueado.
- Ao final de cada fase: rode `npm run lint`, `npm run typecheck` e `npm test`, corrija o que falhar e faça **um commit** (Conventional Commits em pt-BR).
- Antes de começar, escreva um plano curto (no máximo 15 linhas) e siga direto para a Fase 1.
- Seja econômico: não releia arquivos que acabou de escrever, não imprima arquivos inteiros e leia só o trecho relevante dos erros.

## Fases

**Fase 1 — Fundação**
Schema Prisma completo (§7), migration, seed (§8), Auth.js com Credentials e papéis, proteção de rotas por papel, layout com sidebar no desktop e abas inferiores no mobile, tema claro/escuro, tokens visuais da skill `empresta-ui`, `<StatusBadge>`. Login funcionando com os usuários do seed.

**Fase 2 — Domínio**
Funções puras de `src/lib/domain` listadas na skill `empresta-dominio`, com testes Vitest cobrindo os casos de borda. Services com transações, eventos, notificações e lista de espera.

**Fase 3 — Colaborador**
`/catalogo`, `/catalogo/[id]` (calendário de disponibilidade + pedido + lista de espera), `/emprestimos`, `/fila`, `/avisos`.

**Fase 4 — Gestor**
`/gestor` (painel), `/gestor/solicitacoes`, `/gestor/movimentacoes`, retirada com checklist e termo, devolução com checklist comparativo, `/gestor/inventario`, `/gestor/unidades/[id]`.

**Fase 5 — Acabamento**
Revise todas as telas em 360px, 390px e 1440px, nos temas claro e escuro. Garanta os estados de carregando, vazio e erro. Verifique todos os critérios de aceite do §10. Rode `npm run build`. Escreva o `README.md` com: visão geral, stack, como rodar, usuários de teste, decisões técnicas e o que ficou fora do escopo.

Ao terminar, responda com um resumo curto: o que foi feito, critérios de aceite atendidos e pendências, se houver.
