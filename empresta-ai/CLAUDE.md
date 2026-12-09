# Empresta.ai

Sistema de comodato de equipamentos de TI. Especificação completa: `docs/escopo.md` (fonte da verdade para regras, telas e dados).

## Stack
Next.js (App Router) + TypeScript strict · Prisma + SQLite · Auth.js (Credentials, sessão JWT) · Tailwind + shadcn/ui · Zod · Server Actions · Vitest · date-fns.

**Use as APIs das versões instaladas em `package.json`**, não as de memória. Em dúvida sobre uma API (Next, Prisma, Auth.js, Tailwind), consulte `node_modules/<pacote>` ou a documentação da versão instalada antes de escrever código.

## Comandos
```
npm run dev          # servidor local
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest
npm run build        # build de produção
npx prisma migrate dev --name <nome>
npx prisma db seed
```

## Estrutura
```
src/app/(auth)/login        login
src/app/(app)/...           telas do colaborador
src/app/(app)/gestor/...    telas do gestor
src/components/ui           shadcn (não editar à mão sem motivo)
src/components/<feature>    componentes de cada área
src/lib/domain              regras puras, sem Prisma, 100% testadas
src/server/services         acesso a dados + transações (usa lib/domain)
src/server/actions          Server Actions finas: auth → Zod → service → revalidate
prisma/                     schema, migrations, seed
```

## Convenções
- Interface, mensagens de erro e seed em **português do Brasil**. Código (nomes de variáveis, funções) pode misturar, mas mantenha consistente com o schema.
- Toda regra de negócio fica em `src/lib/domain` como função pura e é chamada pelo service; **nunca confie só na validação do cliente**.
- Server Actions retornam `{ ok: true, data } | { ok: false, error }`; nunca lançam para a UI.
- Operações que checam e gravam disponibilidade usam `prisma.$transaction`.
- Toda mudança de status grava um `Event`.
- Server Components por padrão; `"use client"` só onde há interação.
- Sem `any`. Sem dependências novas sem necessidade clara.

## Skills
- `empresta-dominio` — ao mexer em empréstimos, disponibilidade, fila, checklist, status.
- `empresta-ui` — ao criar ou alterar qualquer tela ou componente.

## Economia de contexto
- Leia `docs/escopo.md` uma vez por sessão; não releia arquivos que você acabou de escrever.
- Abra imagens de `docs/design/` só da tela que estiver implementando.
- Rode comandos com saída enxuta (ex.: `npm test -- --reporter=dot`) e leia só o erro relevante.

## Commits
Conventional Commits em português, um por etapa concluída e verificada (`feat: checklist de devolução`). Rode `lint`, `typecheck` e `test` antes de cada commit.
