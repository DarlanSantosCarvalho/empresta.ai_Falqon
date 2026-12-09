# Empresta.ai — Escopo do MVP

Sistema web de **comodato de equipamentos de TI** dentro de uma empresa. A TI empresta notebooks, monitores, celulares de teste, câmeras e acessórios aos colaboradores por um período definido; o colaborador devolve o bem nas mesmas condições.

**Problema que resolve:** hoje o controle é feito em planilha. Ninguém sabe o que está livre, quem está com o quê, o que está atrasado nem em que estado o equipamento voltou.

---

## 1. Papéis

| Papel | Pode |
|---|---|
| **Colaborador** | Ver catálogo, solicitar empréstimo, cancelar pedido antes da retirada, entrar/sair da lista de espera, ver seus empréstimos e avisos. |
| **Gestor** (TI) | Tudo do colaborador + aprovar/recusar pedidos, registrar retirada e devolução com checklist, gerenciar inventário, ver histórico das unidades. |

Login por e-mail e senha. Não há cadastro público: usuários vêm do seed.

---

## 2. Conceitos

- **Categoria** — Notebooks, Monitores, Celulares de teste, Câmeras, Acessórios. Cada categoria tem seu **checklist de conferência**.
- **Equipamento** — o modelo (ex.: "Dell Latitude 5440"). Tem especificações, imagem (URL) e **prazo máximo de empréstimo em dias**.
- **Unidade** — o item físico. Tem **patrimônio** (ex.: `PAT-00231`), nº de série, status e estado de conservação.
- **Empréstimo** — pedido de um colaborador para um **equipamento** num **período (datas, inclusivas)**. A **unidade** é atribuída na aprovação.
- **Lista de espera** — fila por equipamento, para quando não há unidade livre.

---

## 3. Ciclo de vida

### Empréstimo
```
SOLICITADO ──aprovar──▶ APROVADO ──retirar──▶ RETIRADO ──devolver──▶ DEVOLVIDO
    │                      │
    ├──recusar──▶ RECUSADO  └──cancelar──▶ CANCELADO
    └──cancelar──▶ CANCELADO
```
- **Atrasado** não é status: é derivado (`status = RETIRADO` e `dataFim < hoje`).
- Devolução com não conformidade continua `DEVOLVIDO`, com `possuiOcorrencia = true`.

### Unidade
`DISPONIVEL` · `EMPRESTADA` · `MANUTENCAO` · `BAIXADA`
- Retirada → `EMPRESTADA`.
- Devolução sem pendências → `DISPONIVEL`. Com pendência → `MANUTENCAO`.
- Gestor conclui manutenção → `DISPONIVEL`. Gestor pode dar baixa → `BAIXADA` (sai do acervo).

---

## 4. Regras de negócio

**R1. Período** — `dataInicio >= hoje`, `dataFim >= dataInicio`, duração (dias inclusivos) `<= equipamento.prazoMaximoDias`. Datas sem hora, fuso `America/Bahia`.

**R2. Limite por pessoa** — no máximo **3** empréstimos ativos (`SOLICITADO`, `APROVADO`, `RETIRADO`) por colaborador.

**R3. Disponibilidade de um equipamento num período** —
`unidades operacionais (DISPONIVEL ou EMPRESTADA)` − `empréstimos do equipamento com período sobreposto em SOLICITADO, APROVADO ou RETIRADO`.
Pedidos pendentes também consomem capacidade, para que a TI nunca aprove mais do que tem. Se o resultado for `<= 0`, não é possível solicitar: o colaborador pode entrar na lista de espera.

**R4. Sobreposição** — dois períodos se sobrepõem quando `a.inicio <= b.fim && b.inicio <= a.fim`.

**R5. Aprovação sem conflito** — ao aprovar, o gestor escolhe uma unidade operacional sem nenhum empréstimo `APROVADO`/`RETIRADO` sobreposto. O sistema sugere a primeira livre. A checagem e a gravação rodam **na mesma transação**.

**R6. Recusa** exige motivo. **Cancelamento** só pelo próprio colaborador e só em `SOLICITADO` ou `APROVADO`.

**R7. Retirada** — só para `APROVADO` com `dataInicio <= hoje`. Exige:
- checklist de conferência completo (estado em que o item **saiu**);
- aceite do **termo de responsabilidade** (checkbox obrigatório, registra data/hora).

**R8. Devolução** — só para `RETIRADO`. Exige checklist completo:
- cada item marcado **Conforme** ou **Não conforme**; nenhum vem pré-marcado e não existe "marcar todos";
- item não conforme exige observação;
- tudo conforme → unidade `DISPONIVEL`;
- qualquer não conformidade → unidade `MANUTENCAO`, empréstimo com ocorrência, colaborador notificado.

**R9. Lista de espera** — um colaborador tem no máximo uma entrada ativa por equipamento. Quando uma unidade é liberada (devolução conforme, cancelamento, recusa, fim de manutenção), o **primeiro da fila** ainda não avisado recebe a notificação "Chegou sua vez" (`AGUARDANDO → AVISADO`). Quando ele cria um pedido para aquele equipamento, a entrada vira `ATENDIDO`. O colaborador pode sair da fila a qualquer momento.

**R10. Auditoria** — toda mudança de status de empréstimo ou unidade gera um `Evento` (quem, quando, o quê).

**R11. Snapshot do checklist** — ao registrar retirada/devolução, o **texto** de cada item é copiado para o registro. Mudanças futuras no checklist da categoria não alteram o histórico.

---

## 5. Notificações (no app)

Geradas por eventos: pedido aprovado · pedido recusado (com motivo) · chegou sua vez na fila · devolução registrada com ocorrência · **lembrete de atraso** (enviado manualmente pelo gestor com o botão "Notificar" na lista de atrasados; no máximo um por empréstimo por dia).

Prazos (vence em breve / atrasado) **não** são notificações: aparecem como alertas calculados nas telas.

---

## 6. Telas

### Colaborador
| Rota | Tela |
|---|---|
| `/catalogo` | Busca, filtro por categoria, "somente disponíveis", cards com disponibilidade e tamanho da fila. |
| `/catalogo/[id]` | Detalhe, especificações, calendário de disponibilidade (60 dias), formulário de pedido com validação ao vivo; sem disponibilidade → "Entrar na lista de espera". |
| `/emprestimos` | Abas Ativos / Histórico. Prazo com barra de progresso, alerta de atraso, cancelar quando permitido. Detalhe mostra checklists de retirada e devolução. |
| `/fila` | Minhas entradas na lista de espera com posição e "Sair da fila". |
| `/avisos` | Notificações com lido/não lido. |

### Gestor
| Rota | Tela |
|---|---|
| `/gestor` | Painel: KPIs (pendentes, retiradas hoje, devoluções hoje, atrasados, em manutenção, taxa de uso) e listas "Para retirar hoje", "Para devolver hoje", "Atrasados", "Pedidos pendentes". |
| `/gestor/solicitacoes` | Tabela filtrável; drawer com detalhes, escolha de unidade (sugerida) e aprovar/recusar. |
| `/gestor/movimentacoes` | "Retiradas e devoluções": empréstimos aprovados a retirar e retirados a devolver, filtráveis por data (hoje, próximos 7 dias, atrasados), com atalho para registrar. |
| `/gestor/emprestimos/[id]/retirada` | Checklist de saída + termo de responsabilidade. |
| `/gestor/emprestimos/[id]/devolucao` | Checklist de devolução comparando com o estado da retirada; resumo e confirmação. |
| `/gestor/inventario` | Equipamentos com contagens por status; unidades expansíveis; criar/editar equipamento e unidade; concluir manutenção; dar baixa. |
| `/gestor/unidades/[id]` | Linha do tempo de eventos da unidade, com resultado dos checklists. |

Layout: sidebar recolhível no desktop; barra de abas inferior no mobile. Referência visual em `docs/design/`.

---

## 7. Modelo de dados

```
User            id, nome, email (único), senhaHash, papel (COLABORADOR|GESTOR), departamento
Category        id, nome, slug
ChecklistItem   id, categoryId, texto, ordem
Equipment       id, categoryId, nome, marca, descricao, especificacoes (JSON), imagemUrl, prazoMaximoDias, ativo
Unit            id, equipmentId, patrimonio (único), numeroSerie, status, conservacao, observacoes
Loan            id, userId, equipmentId, unitId?, dataInicio, dataFim, finalidade?, status,
                motivoRecusa?, aprovadoPorId?, aprovadoEm?, retiradoEm?, termoAceitoEm?,
                devolvidoEm?, possuiOcorrencia, criadoEm
LoanCheck       id, loanId, tipo (RETIRADA|DEVOLUCAO), texto, conforme, observacao?, ordem
WaitlistEntry   id, userId, equipmentId, status (AGUARDANDO|AVISADO|ATENDIDO|SAIU), criadoEm, avisadoEm?
Notification    id, userId, tipo, titulo, mensagem, link?, lida, criadoEm
Event           id, tipo, loanId?, unitId?, atorId, descricao, criadoEm
```
Índices em `Loan(equipmentId, status)`, `Loan(unitId, status)`, `WaitlistEntry(equipmentId, status, criadoEm)`.

---

## 8. Seed

- 1 gestor (`gestor@empresta.ai`) e 4 colaboradores (`ana@`, `bruno@`, `carla@`, `diego@empresta.ai`), todos com a senha de teste `empresta123`.
- 5 categorias com checklists:
  - **Notebooks:** Liga e inicia normalmente · Tela sem riscos ou trincas · Teclado e touchpad funcionando · Carcaça sem danos · Carregador devolvido · Contas pessoais desconectadas
  - **Monitores:** Liga sem manchas ou pixels mortos · Base e suporte inteiros · Cabos devolvidos
  - **Celulares de teste:** Liga e carrega · Tela e câmera sem danos · Capa e carregador devolvidos · Conta pessoal removida
  - **Câmeras:** Liga e fotografa · Lente sem riscos · Bateria, carregador e cartão de memória devolvidos
  - **Acessórios:** Funciona normalmente · Sem danos aparentes · Cabos e peças completos
- ~10 equipamentos e ~30 unidades.
- Empréstimos em todos os estados, incluindo **um atrasado**, **um devolvido com ocorrência** (unidade em manutenção), retiradas e devoluções para **hoje**, e pedidos pendentes.
- Um equipamento esgotado com 2 pessoas na lista de espera.

---

## 9. Fora do escopo

E-mail/push reais, SSO, multiempresa, upload de arquivos (imagens por URL), edição de checklist pela interface, relatórios exportáveis, app nativo.

---

## 10. Critérios de aceite

- [ ] É impossível aprovar duas reservas sobrepostas para a mesma unidade, inclusive em requisições simultâneas.
- [ ] Pedido fora do prazo máximo, com data passada ou acima do limite de 3 é bloqueado no servidor com mensagem clara.
- [ ] Devolução não pode ser concluída sem todos os itens do checklist respondidos e observações nas não conformidades.
- [ ] Não conformidade manda a unidade para manutenção e notifica o colaborador.
- [ ] Unidade liberada avisa o primeiro da fila.
- [ ] Colaborador não acessa rotas `/gestor`.
- [ ] Todas as telas funcionam em 360px, 390px e 1440px, em tema claro e escuro.
- [ ] Testes das regras de domínio passando; `lint`, `typecheck` e `build` sem erros.
