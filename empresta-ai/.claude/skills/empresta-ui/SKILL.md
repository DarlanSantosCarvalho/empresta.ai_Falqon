---
name: empresta-ui
description: Sistema visual e padrões de interface do Empresta.ai (tokens, status, layout responsivo, estados de tela, acessibilidade). Use ao criar ou alterar qualquer página ou componente.
---

# Interface do Empresta.ai

## Referência visual
- **Tokens oficiais:** `docs/design/design-system.md` (cores claro/escuro, tipografia, espaçamento, raios, motion, tom de voz). É a fonte da verdade visual: leia uma vez, na Fase 1, e transforme em CSS variables do shadcn em `globals.css` + configuração do Tailwind. Depois disso, use os tokens, não o arquivo.
- **Telas:** PNGs gerados no Stitch em `docs/design/` (`NN-nome.png`). **Abra só a imagem da tela que está implementando.** Siga estrutura, hierarquia e espaçamento da imagem, implementando com shadcn/ui e os tokens — não copie valores soltos.
- **Elementos só de demonstração nas imagens — não implemente:** seletores de estado da tela (ex.: "Catálogo | Carregando | Sem resultados"), o alternador "Visão ativa: Colaborador / Gestor" (o papel vem da sessão) e fotos cinzas de placeholder (as imagens reais vêm de `imagemUrl`). Nas capturas mobile, a barra fixa inferior pode aparecer no meio da imagem: ela fica presa ao rodapé da tela.

## Resumo dos tokens
- **Ação primária:** teal `#0F766E` (claro) / `#5EEAD4` (escuro). Só para ação principal e estado ativo.
- **Superfícies:** neutros quentes (`#FAF9F7` fundo claro, `#141210` escuro); bordas 1px (`outline-variant`) no lugar de sombras.
- **Raio:** 12px cards e painéis, 8px botões e inputs, `full` em chips e badges.
- **Espaçamento:** grade de 8px (meio passo 4px); margem de página 24px; conteúdo com largura máxima de 1280px.
- **Tipografia:** Inter (interface) e Source Code Pro (patrimônio, nº de série), via `next/font`. Datas, prazos e contagens com `tabular-nums`.
- **Motion:** 120–200ms, só `opacity`, `transform` e cor; respeitar `prefers-reduced-motion`.
- **Tema:** claro por padrão, escuro suportado (`next-themes`), ambos com contraste AA.

## Status — um único componente `<StatusBadge>`
| Status | Cor |
|---|---|
| Solicitado | âmbar |
| Aprovado | azul |
| Retirado | teal |
| Atrasado (derivado) | vermelho |
| Devolvido | cinza neutro |
| Recusado / Cancelado | cinza apagado |
| Unidade: Disponível / Emprestada / Manutenção / Baixada | verde / teal / âmbar / cinza |

Mapeamento centralizado em `src/lib/status.ts`. Nunca use cor como único sinal: sempre com texto.

## Layout
- **Desktop (≥1024px):** sidebar recolhível (240px / 64px) + top bar de 64px (busca, sino com contador, menu do usuário).
- **Mobile e tablet (<1024px):** barra de abas inferior — colaborador: Catálogo, Empréstimos, Fila, Avisos, Perfil; gestor: Painel, Solicitações, Inventário, Avisos, Perfil.
- No mobile: tabelas viram listas de cards, drawers viram bottom sheets, ação primária em barra fixa inferior.
- Teste em 360px, 390px e 1440px.

## Toda tela tem
- Estado **carregando** (`loading.tsx` com skeleton no formato do conteúdo).
- Estado **vazio** com frase útil e próxima ação ("Nenhum empréstimo ativo. Explorar catálogo").
- Estado de **erro** (`error.tsx`) com opção de tentar de novo.
- Feedback de ação com toast (sonner) e botões em estado pendente (`useFormStatus`/`useTransition`).

## Checklist (retirada e devolução)
Componente único `<ChecklistConferencia>`:
- Cada item com controle segmentado **Conforme / Não conforme**; nenhum pré-selecionado; sem "marcar todos".
- "Não conforme" expande observação obrigatória.
- Progresso "4 de 6 itens conferidos".
- Na devolução, mostra ao lado o resultado da retirada ("saiu assim / voltou assim").
- Rodapé fixo com resumo e botão de concluir desabilitado até completar; diálogo de confirmação quando houver não conformidade.

## Acessibilidade
Rótulos em todos os campos, foco visível, alvos de toque ≥44px, navegação por teclado nos controles segmentados e no calendário, `aria-live` para mensagens de validação.

## Texto
Português do Brasil, frases curtas, verbos de ação nos botões ("Solicitar empréstimo", "Concluir devolução"). Datas no formato `09 dez. 2026`.
