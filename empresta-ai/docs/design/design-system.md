---
name: "Empresta.ai Design System"
description: "Design system operacional, calmo e confiável para o sistema interno de empréstimo de equipamentos de TI Empresta.ai."
---

## Overview

O **Empresta.ai** é um sistema interno de empréstimo de equipamentos de TI para empresas de médio porte, atendendo dois perfis: **Colaborador** e **Gestor**. A direção visual é moderna, calma, confiável e operacional — inspirada na clareza do Linear e da Vercel, sem ornamentos supérfluos, gradientes roxos ou glassmorphism.

A interface prioriza escaneabilidade rápida, hierarquia tipográfica nítida, números tabulares para datas, prazos e etiquetas patrimoniais, e contraste acessível em modo claro (padrão) e modo escuro.

## Colors

A paleta combina superfícies neutras quentes com uma única cor de ação forte: **Deep Teal (`#0F766E`)**, reservada exclusivamente para ações primárias e estados ativos. Cores semânticas de status são aplicadas apenas em chips de estado e indicadores operacionais.

- **Primary (`#0F766E`):** Usada em botões primários, links ativos, abas selecionadas e indicadores de disponibilidade imediata.
- **Warm Neutrals:** Superfícies em cinza neutro quente com bordas sutis de `1px` para estruturar cards e painéis sem sombras pesadas.
- **Status Chips:**
  - *Solicitado*: âmbar (`status-requested-bg` / `status-requested-fg`)
  - *Aprovado*: azul (`status-approved-bg` / `status-approved-fg`)
  - *Retirado*: teal (`status-checked-out-bg` / `status-checked-out-fg`)
  - *Atrasado*: vermelho (`status-overdue-bg` / `status-overdue-fg`)
  - *Devolvido*: cinza neutro (`status-returned-bg` / `status-returned-fg`)
  - *Recusado / Cancelado*: cinza atenuado (`status-cancelled-bg` / `status-cancelled-fg`)

```yaml
colors:
  deep-teal: "#0F766E"
  status-requested-bg: "#FEF3C7"
  status-requested-fg: "#92400E"
  status-approved-bg: "#DBEAFE"
  status-approved-fg: "#1E40AF"
  status-checked-out-bg: "#CCFBF1"
  status-checked-out-fg: "#0F766E"
  status-overdue-bg: "#FEE2E2"
  status-overdue-fg: "#991B1B"
  status-returned-bg: "#F5F5F4"
  status-returned-fg: "#44403C"
  status-cancelled-bg: "#E7E5E4"
  status-cancelled-fg: "#57534E"
  light:
    primary: "#0F766E"
    on-primary: "#FFFFFF"
    primary-container: "#CCFBF1"
    on-primary-container: "#0F766E"
    secondary: "#466460"
    on-secondary: "#FFFFFF"
    secondary-container: "#E8F3F0"
    on-secondary-container: "#283231"
    tertiary: "#92400E"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FEF3C7"
    on-tertiary-container: "#78350F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF9F7"
    on-background: "#1F1B17"
    surface: "#FAF9F7"
    surface-dim: "#E7E5E4"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F4F1"
    surface-container: "#EFECE8"
    surface-container-high: "#E7E5E4"
    surface-container-highest: "#DDD9D4"
    on-surface: "#1F1B17"
    surface-variant: "#E7E5E4"
    on-surface-variant: "#57534E"
    outline: "#78716C"
    outline-variant: "#D6D3D1"
    inverse-surface: "#292524"
    inverse-on-surface: "#FAF9F7"
    inverse-primary: "#5EEAD4"
  dark:
    primary: "#5EEAD4"
    on-primary: "#042F2E"
    primary-container: "#0F766E"
    on-primary-container: "#CCFBF1"
    secondary: "#ACCDC8"
    on-secondary: "#173532"
    secondary-container: "#283231"
    on-secondary-container: "#D9E5E2"
    tertiary: "#FCD34D"
    on-tertiary: "#451A03"
    tertiary-container: "#78350F"
    on-tertiary-container: "#FEF3C7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#141210"
    on-background: "#F5F4F1"
    surface: "#141210"
    surface-dim: "#141210"
    surface-bright: "#2E2A26"
    surface-container-lowest: "#0E0C0B"
    surface-container-low: "#1C1917"
    surface-container: "#231F1D"
    surface-container-high: "#2E2A26"
    surface-container-highest: "#3A3530"
    on-surface: "#F5F4F1"
    surface-variant: "#2E2A26"
    on-surface-variant: "#A8A29E"
    outline: "#78716C"
    outline-variant: "#3A3530"
    inverse-surface: "#F5F4F1"
    inverse-on-surface: "#1F1B17"
    inverse-primary: "#0F766E"
```

## Typography

A tipografia usa **Inter** para títulos e interface funcional, garantindo legibilidade em telas densas e dispositivos móveis, e **Source Code Pro** para etiquetas patrimoniais, códigos de série e dados técnicos tabulares (`tabular-nums`).

```yaml
typography:
  display-md:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

O sistema segue uma grade rigorosa de **8px** (com meio passo de `4px` para micro-ajustes). No desktop (`>= 1024px`), utiliza uma barra lateral esquerda recolhível (`240px` expandida / `64px` recolhida), barra superior fixa de `64px` com busca global, sino de notificações e menu do usuário, e área de conteúdo fluida com largura máxima de `1280px` e margens generosas (`24px`–`32px`). No mobile (`< 1024px`), exibe coluna única com barra de navegação inferior fixa com 5 destinos (*Catálogo*, *Empréstimos*, *Fila*, *Avisos*, *Perfil*) e alvos de toque mínimos de `44px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

A hierarquia visual é construída com **bordas sutis de `1px`** (`outline-variant`) e degraus tonais entre superfícies (`surface` -> `surface-container-lowest` para cards), evitando sombras pesadas, glassmorphism ou desfoques de fundo. Estados de foco utilizam anel visível de `2px` (`ring-2 ring-light-primary dark:ring-dark-primary`) para conformidade WCAG AA.

## Shapes

Os cantos arredondados reforçam a sensação de precisão operacional: `12px` (`rounded-md`) em cards de equipamento e painéis, `8px` (`rounded`) em botões e campos de entrada, e `9999px` (`rounded-full`) em chips de filtro e badges de status.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

As transições são rápidas e contidas (`120ms` a `200ms`), animando apenas `opacity`, `transform` e cores de superfície em hover/active. Esqueletos de carregamento usam pulso sutil de opacidade. Respeitar `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Idioma e tom:** Português brasileiro (pt-BR), tom claro, direto, calmo e operacional. Sem jargões de marketing ou exclamações excessivas.
- **Capitalização:** Sentence case em títulos, botões, abas e rótulos (ex.: *Somente disponíveis*, *Solicitar empréstimo*).
- **Ações:** Verbos objetivos que descrevem o resultado (*Solicitar empréstimo*, *Entrar na fila*, *Limpar filtros*).
- **Números e prazos:** Sempre com `tabular-nums` (*4 de 6 disponíveis*, *Até 30 dias*, *3 na fila*).
- **Estados vazios:** Explicam brevemente o motivo e oferecem ação imediata (*Nenhum equipamento encontrado* + botão *Limpar filtros*).

## Components

Implemente com **shadcn/ui** (Button, Card, Badge, Input, Switch, Tabs, Dialog, Sheet, Table, Calendar, Sonner) estilizados com os tokens acima. Não há arquivos HTML de componentes neste repositório.
