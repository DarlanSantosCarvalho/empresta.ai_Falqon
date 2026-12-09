# Empresta.ai

Sistema de comodato de equipamentos de TI. Colaboradores consultam o catálogo, veem a disponibilidade por dia e pedem empréstimos; a equipe de TI aprova, entrega e recebe as unidades com checklist de conferência, controla atrasos, fila de espera, manutenção e inventário.

Especificação completa em [`docs/escopo.md`](docs/escopo.md).

## Visão geral

**Colaborador**
- `/catalogo`: busca, filtro por categoria e "somente disponíveis".
- `/catalogo/[id]`: especificações, calendário de 60 dias e pedido com validação na hora (prazo máximo, limite de 3 ativos, unidades livres no período). Se não houver unidade livre, oferece entrar na fila.
- `/emprestimos`: ativos e histórico, com barra de prazo e cancelamento de pedidos ainda não retirados. `/emprestimos/[id]` mostra a linha do tempo e os checklists.
- `/fila`, `/avisos`, `/perfil`.

**Gestor** (`/gestor/*`, bloqueado para colaboradores)
- Painel com indicadores e listas do dia (retirar, devolver, atrasados, pendentes).
- Solicitações com análise em drawer e unidade sugerida; aprovação ou recusa com motivo.
- Retiradas e devoluções; checklist de retirada com termo de responsabilidade; checklist de devolução comparando com a retirada, observação obrigatória em não conformidade e confirmação.
- Inventário: modelos, unidades, cadastro e edição, conclusão de manutenção e baixa. Histórico de cada unidade com o resultado dos checklists.

## Stack

Next.js 16 (App Router, Server Actions, `cacheComponents`) · TypeScript strict · Prisma 7 + SQLite (adapter `better-sqlite3`) · Auth.js v5 (Credentials, JWT) · Tailwind CSS 4 + shadcn/ui (Base UI) · Zod 4 · date-fns · Vitest.

## Como rodar

Requisitos: Node.js 22+ (desenvolvido no 24).

```bash
npm install
cp .env.example .env          # defina AUTH_SECRET (ex.: npx auth secret)
npx prisma migrate dev        # cria prisma/dev.db
npx prisma db seed            # dados de demonstração relativos à data de hoje
npm run dev                   # http://localhost:3000
```

Outros comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run db:reset` (recria o banco e roda o seed).

## Usuários de teste

Senha de todos: `empresta123`

| Usuário | E-mail | Situação no seed |
|---|---|---|
| Gabriela Souza (gestora) | gestor@empresta.ai | Acesso à área de gestão |
| Ana Ribeiro | ana@empresta.ai | Empréstimo em andamento, retirada para hoje, pedido pendente |
| Bruno Almeida | bruno@empresta.ai | Empréstimo atrasado; no limite de ativos |
| Carla Mendes | carla@empresta.ai | Devolução para hoje, devolução com ocorrência, na fila do ThinkPad |
| Diego Santos | diego@empresta.ai | Histórico variado, na fila do ThinkPad |

O seed gera datas relativas ao dia em que roda; rode-o de novo para "reiniciar" o cenário.

## Decisões técnicas

- **Regras puras em `src/lib/domain`** (período, disponibilidade, máquina de estados, checklist, fila), 100% cobertas por testes. Os services em `src/server/services` só buscam dados, chamam o domínio e gravam.
- **Concorrência:** criação e aprovação de pedidos leem, verificam e gravam dentro de `prisma.$transaction`. O adapter `better-sqlite3` serializa as transações, e as trocas de status usam `updateMany` condicionado ao status esperado, então duas aprovações simultâneas da mesma unidade resultam em uma aprovação e um erro claro. Há teste de integração disso.
- **Capacidade conservadora (R3):** pedidos pendentes também consomem capacidade no período, para o colaborador não ver "disponível" e ter a aprovação negada depois.
- **Datas sem hora:** cada dia é guardado como meia-noite UTC e "hoje" é calculado no fuso `America/Bahia`, com aritmética própria, para não depender do fuso do servidor.
- **Prisma 7 fixado:** o boilerplate trazia o CLI do Prisma 8 em pré-lançamento, sem fluxo de migração para SQLite; foi alinhado ao client 7.
- **Toda mudança de status grava um `Event`**, que alimenta as linhas do tempo de empréstimo e de unidade.
- **Server Actions** retornam `{ ok, data } | { ok: false, error }` com mensagens em português; a validação do cliente é só conveniência e o servidor revalida tudo.
- **Interface:** Server Components por padrão; todas as rotas têm `loading.tsx` com skeleton e há `error.tsx` e 404 próprios. No mobile, tabelas viram cards, drawers viram bottom sheets e a ação primária fica numa barra fixa. Revisado em 360, 390 e 1440 px, claro e escuro.

## Fora do escopo

- Envio real de e-mail ou push: as notificações ficam dentro do sistema (`/avisos`).
- Cadastro de usuários, recuperação de senha e SSO: os usuários vêm do seed.
- Upload de imagens: equipamentos usam uma URL de imagem e, sem ela, um ícone da categoria.
- Lembretes automáticos agendados: o gestor envia o lembrete de atraso manualmente (no máximo um por dia).
- Relatórios e exportação de dados.
