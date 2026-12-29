# 05 — Catálogo de Telas

Mapa tela → arquivos + hooks gerados + regras não-óbvias. Atualizar ao adicionar/alterar tela.

> **Âncora:** sincronizado em commit `6a6edc3`.
> **Fonte de verdade de endpoints/payloads: `moneyly-back/openapi.json`.** Hooks: `src/api/generated/hooks/<tag>`. Em divergência, vale o openapi → regerar.

## Auth — `/auth`

- `(routes)/(public)/auth/` (`page.tsx`, `(sign-in)/sign-in.form.tsx`, `auth.schema.tsx`).
- Hooks `auth/auth.ts`: sign-in, Google, refresh, logout. Cadastro fechado no back (`SIGN_UP_ENABLED`), sem tela. `AuthProvider.setAuth` grava cookie + `localStorage.auth_user`. Refresh automático no interceptor (fila anti-corrida).

## Dashboard — `/dashboard`

- `(routes)/(private)/dashboard/page.tsx`: uma grade só, com o DOM na ordem do celular (Saldo Livre, calendário do período, Entrou e Saiu, Para onde foi, Suas contas, Transações recentes). A partir de `lg` são 12 colunas: Saldo Livre e Para onde foi à esquerda, calendário com Entrou e Saiu à direita, Suas contas e Transações recentes dividindo a última linha. De `tablet` até `lg`, Para onde foi e Suas contas ficam lado a lado.
- Saldo Livre: `src/components/cards/free-balance-section.tsx`, `free-balance-gauge.tsx` (medidor de traços), `delta-pill.tsx` (comparação com o período anterior) e `account-freshness.helpers.ts`. Tem "Fazer check-in" e "Registrar horas" (dialog).
- Calendário do período: `period-calendar-section.tsx`, `period-calendar-cell.tsx`, `day-detail-dialog.tsx` e `calendar-bills-list.tsx` (`bill-row.tsx`, `card-event-row.tsx`, `last-paid-bill.tsx`; o pagar e desfazer está em `src/components/cards/bill-payment-status.tsx` e `bill-payment.action.tsx`); regras em `period-calendar.helpers.ts`. Gasto do dia pela data da compra; itens futuros vêm de `freeBalance.events`.
- Demais blocos: `flow-cards.tsx` (Entrou e Saiu contra `spending.samePoint`), `category-blocks-section.tsx` (blocos proporcionais e a linha de estornos quando eles somam mais que o "Saiu"), `accounts-overview-section.tsx`, `subscriptions-notice.tsx` e `setup-checklist.tsx`.
- Hooks: `overview/overview.ts` (`useGetOverviewForecast`, `useGetOverviewDashboard`, `useGetOverviewCardBills`, `useGetOverviewInsights`), `accounts` (inclui marcar e desfazer pagamento de fatura), `useGetTransactions`, `useGetUserFinancialPeriods` e `useGetRecurringTransactions` (checklist).

## Faturas — `/card-bills`

- `(routes)/(private)/card-bills/page.tsx` compõe quatro blocos, na ordem do celular: `card-tiles.tsx`, `month-columns.tsx`, `bill-detail.tsx` (ao lado do mês a mês a partir de `lg`) e `installment-tracks.tsx` (`installment-track.tsx`).
- Detalhe: `bill-categories.tsx` (fatura com lançamentos; a linha "são parcelas" abre a lista), `bill-installments.tsx` (só parcelas) e `installment-rows.tsx` (linha comum aos dois).
- Regras em `card-bills.helpers.ts` e `card-bills.mapper.ts`; estado (cartão e mês escolhidos, em `?card=` e `due=` na URL) em `card-bills.action.tsx`.
- Hooks: `overview/overview.ts` (`useGetOverviewCardBills`, `useGetOverviewCardBillsHistory`) e `accounts`. Valores iguais aos do Início: o front não recalcula o total.
- Começa no cartão de maior fatura e na fatura devida. Marcar como paga mantém a fatura na tela, para o "Desfazer" continuar à vista.
- Fatura depois da devida não tem botão. Sem a fatura devida (falha em `card-bills`), só a fechada pode ser paga.
- Fim de cada compra parcelada vem do número da última parcela conhecida, porque o histórico para em 12 meses. Acima de 12 parcelas a trilha vira barra contínua.

## Check-in — `/check-in` (F21)

- `check-in/page.tsx` monta tudo numa tela só, sem passos; `check-in.action.tsx` tem o reducer e a ordem de gravação (cartões, contas, caixinhas, faturas abertas).
- Contas: `check-in-timeline.tsx` (`-row`, `-bar`) mostra 45 dias por conta: coberto, o que falta, o que o arquivo cobre e o movimento por dia. Geometria e regra do que falta em `check-in-timeline.helpers.ts`; texto da linha e menu "⋮" (`check-in-file-menu.tsx`) em `check-in-row-status.helpers.ts`.
- Envio: `check-in-upload-strip.tsx`, soltar em qualquer ponto (`src/hooks/use-file-drop.ts`, `check-in-drop-overlay.tsx`) e a bandeja `check-in-file-tray.tsx`, só com o que está sendo lido, sem conta ou com erro. Durante leitura e gravação nada entra.
- Revisão: `check-in-exceptions.tsx` (uma linha por exceção, `check-in-choice.tsx`, `import-category-picker.tsx`), `check-in-bank-fields.tsx` (fatura aberta e saldo da caixinha) e `check-in-confirm-card.tsx` (resumo, salário e botão, fixo embaixo até 996 px). Resultado: `check-in-result.tsx`.
- Hooks `transactions/transactions.ts` (`usePostTransactionsImportPreview`, `usePostTransactionsImport`), `accounts` (`usePutAccountsId`, `usePutAccountsIdOpenBill`) e `getOverviewForecast`. Uma prévia por arquivo; o `accountKey` resolve a conta e conta nova é perguntada uma vez.
- Pedem revisão: linha sem categoria identificada, `possible_duplicate` e `transfer`. Transferência sugerida nunca vem aceita. Item em aberto não bloqueia: entra como lançamento comum.
- Arquivo inválido, sem conta ou sem categoria fica de fora e não trava os demais. Falha ao gravar mantém a revisão só com o que falta. A cobertura de antes fica no arquivo (`coveredBefore`): depois de gravar, o trecho verde continua. Detalhe: `specs/features/01-cash-flow-forecast.md`.

## Transactions — `/transactions`

- `page.tsx` + `transaction.table.tsx` + `transaction.utils.ts`; form `src/forms/upsert-transaction.form.tsx` + `transaction.tabs.tsx`.
- Hooks `transactions/transactions.ts`: `useGetTransactions` (paginado), `usePostTransactionsCreate`, `usePut/DeleteTransactions{id}`, summaries. Schema form `src/schemas/transaction.schema.tsx`. Mutação invalida dashboard+lista+summary. Dinheiro: string→number no submit.
- Tipo, conta e categoria ficam na URL (`?type=`, `account=`, `category=`; `src/lib/search-params.ts`). Categoria não tem seletor: aparece como etiqueta removível (`category-filter-chip.tsx`).
- Tabela: Data, Título, Categoria, Conta, Tags e Valor. O título é o `displayTitle` da API (sem o texto do banco); o ícone de detalhes mostra o do extrato. Ordem por data ou valor em `?sort=`, clicando no cabeçalho; trocar volta à página 1. Largura pelo container: Tags sai abaixo de 66rem, Conta abaixo de 57rem e o dia da semana abaixo de 48rem. No celular, cartões agrupados por dia (`transaction-mobile-card.tsx`).
- Categoria e tags trocam na própria linha (`transaction-category-menu.tsx`, `transaction-tags-popover.tsx`, com `use-patch-transaction.ts`). O popover de tags salva ao fechar. Cor e ícone por nome da categoria em `transaction.table.constant.ts`. **Depende de `displayTitle`, `paymentMethod`, `installment`, `billDueDate` e `tags` em `GET /transactions` publicados no back.**
- Tags: até 5, 20 caracteres, minúsculas, sem repetição (`src/lib/tags.ts`); no formulário ficam em "Mais opções" (`src/components/forms/tags-field.tsx`).
- Lista vazia: `transaction-empty-state.tsx` diz o motivo (filtro, período ou nenhuma transação) e oferece o próximo passo; página vazia com total > 0 mantém a mensagem padrão.
- **F38 Intervalo de datas**: `date-range-filter.tsx` + `date-range-filter.helpers.ts`. O intervalo substitui o período (`startDate`/`endDate` sem `periodId`) e desabilita o navegador de período (`Header.periodDisabled`), assim como "Todos os períodos". Calendário em folha inferior até 767 px, popover acima disso. Estado local, some ao recarregar.

## Recurring Transactions — `/recurring-transactions`

- `page.tsx` monta a tela: `recurring-registered.tsx` (título, botão das sugestões e `recurring-transaction.table.tsx`) ou, sem recorrente, `recurring-start.tsx` (sugestões ou estado vazio); ao lado, `recurring-overview.tsx` (`recurring-gauge.tsx` e `recurring-calendar.tsx`). Form `src/forms/upsert-transaction-recurring.form.tsx`.
- Uma consulta de lista (`includeInactive`, `limit` 100); acima disso há paginação e o medidor avisa "só os itens desta página". O calendário usa o período atual, mesmo com outro escolhido no seletor.
- Sugestões: `recurring-suggestions.action.tsx` e `.tsx` (`GET /recurring-transactions/suggestions`, `POST /recurring-transactions/from-suggestions`). Sem recorrente, o medidor e o calendário seguem o que está marcado; com recorrentes, a lista abre num diálogo.
- Recorrente e sugestão viram `ICommitment` (`recurring-commitment.helpers.ts`), que alimenta medidor, calendário e tabela.
- Hooks `recurring-transactions/*`: CRUD + `deactivate`/`reactivate`. Frequência `daily|weekly|monthly|yearly`; `dayOfMonth` só monthly, `dayOfWeek` (0=dom) só weekly. Recorrência é só previsão (entra no Saldo Livre); o back não cria transação. O histórico saiu da interface no F21.

## Categories — `/categories`

- `(routes)/(private)/categories/page.tsx`: `category-board.tsx` (cards `category-cards.tsx`, prateleira `category-shelf.tsx`) e o detalhe (`category-detail.tsx`: `category-panel.tsx` ou `undetailed-panel.tsx`), ao lado a partir de 1200 px e em `category-sheet.tsx` antes disso. Período no `Header` (`PeriodRow` no celular). Sem paginação. `categories-skeleton.tsx` na primeira carga.
- Estado em `category.action.tsx` (entradas em `category-flows.action.ts`, ocultar e remover em `category-remove.action.ts`); ordem, tipo, médias e nomes acessíveis em `category.helpers.ts`; fatura sem compras em `undetailed.helpers.ts` (faturas em blocos no painel: `undetailed-bills.tsx`); blocos de "Onde foi" em `category-panel.helpers.ts`. Categoria escolhida e folha são estado local: nada vai para a URL.
- Hooks: `categories/categories.ts` (`useGetCategories` sem parâmetros, `useGetCategoriesHidden`, `usePutCategoriesShowId`, `useDeleteCategoriesDeleteId`) e `overview/overview.ts` (`useGetOverviewInsights`, um `GET /overview/money-flow` por período do `history` para as entradas, `useGetOverviewInsightsPlaces`).
- Valores, entradas e ocultas falham em separado da lista; consulta pausada sem dado conta como erro, e valor que falhou nunca aparece como zero. Só a falha da lista troca a tela pelo erro.
- Do Moneyly (`userId=null`): nome fixo, só "Ocultar" (volta por "Ocultas"). Próprias: "Renomear" e "Remover". Ocultar e remover usam a mesma rota. Toda escrita invalida `categoryDataQueryKeys()`.
- Form `src/forms/upsert-category.form.tsx` (nome de uma oculta oferece "Mostrar de novo"), schema `src/schemas/category.schema.tsx`. **Depende de `GET /categories/hidden` e `PUT /categories/show/:id` publicados no back.**

## Planner (Budgets + Goals) — removido

- `/planner` saiu no F21, com `add-value-to-goal.form.tsx`, os forms de orçamento e meta e os swipers. Orçamentos e metas continuam no back, mas o front não os usa e o Saldo Livre não os considera.

## Accounts — `/accounts`

- `(routes)/(private)/accounts/page.tsx` compõe quatro blocos, nesta ordem no celular e no computador: `account-totals.tsx`, `account-tiles.tsx` (`account-tile.tsx`), `money-flow-section.tsx` e `card-tiles.tsx` (`card-tile.tsx`, `card-gauge.tsx`). Editar e remover em `account-actions.tsx`; forms `src/forms/upsert-account.form.tsx` e `upsert-transfer.form.tsx`.
- Caminho do dinheiro: `money-flow-chart.tsx` (SVG próprio com `motion`; `money-flow-node.tsx`, `money-flow-link.tsx`), `flow-breadcrumb.tsx` (`flow-crumb-name.tsx`) e `money-flow-panel.tsx` (`flow-summary.tsx`, `flow-paths.tsx`, `flow-transfers.tsx`, `flow-categories.tsx`, `flow-entries.tsx`, `flow-bills.tsx`). O painel fica ao lado do gráfico a partir de `lg`.
- Estado (nível, seleção, trilha e dica) em `money-flow.action.tsx`; contas, cartões e faturas em `accounts.action.tsx`. Grafo e posições em helpers puros (`money-flow*.helpers.ts`).
- Hooks: `overview/overview.ts` (`useGetOverviewMoneyFlow`, `useGetOverviewCardBills` sem período), `transactions` (`getGetTransactionsQueryOptions` com `sort=amount`, 8 por conta), `transfers/transfers.ts` e `accounts`. **Depende de `GET /overview/money-flow` e de `sort` em `GET /transactions` publicados no back.**
- Níveis: Tudo (sem parâmetro), `?flow=income`, `expenses`, `bills` ou o id da conta; valor desconhecido, ou id de cartão, cai em Tudo. Abrir empilha no histórico do navegador; "Voltar", a trilha e o voltar do navegador sobem. A seleção não vai para a URL. Cada entrada do histórico guarda a própria trilha no `history.state` (`money-flow-trail.history.ts`), então ela vale depois de recarregar, voltar, avançar ou sair da tela. Quem escreve o `?flow=` é esse arquivo, na hora do toque; o `nuqs` só lê, porque ele junta os `push` e apaga o `history.state` a cada escrita: **nesta tela, nada pode escrever na URL pelo `nuqs`.**
- O que soma: entradas e gastos das contas que não são cartão, pelo período da transação; transferências e faturas pagas pela data. Fatura marcada como paga à mão não entra. Em Tudo a faixa entre contas é o líquido (círculos entre três ou mais são descontados); no nível da conta, o valor cheio.
- Totais do topo são de agora: "Em contas" (correntes com saldo informado), "Guardado" (caixinhas, com o rendimento estimado) e "Faturas a pagar" (`total` de `card-bills`).
- Invalidação: `src/api/transaction-data-query-keys.ts` e `transfer-query-keys.ts`, o check-in, salvar categoria e remover conta incluem o `money-flow`. Marcar fatura à mão e desfazer não: ela não entra no fluxo.

## Overtime — `/overtime`

- `page.tsx` monta a tela em duas visões: **Ritmo** (`overtime-rhythm-view.tsx`: medidor, pagamento, gráfico acumulado, mês a mês, calendário e dia) e **Plantões** (`overtime.table.tsx`, paginada no cliente). Estado em `overtime.action.ts`; forms `src/forms/upsert-overtime.form.tsx`, `upsert-company.form.tsx`; schema `src/schemas/overtime.schema.tsx`.
- O mês (`overtime-month-navigator.tsx`) fica no cabeçalho pelo `Header navigatorSlot`; no celular, é a primeira linha do corpo (`overtime-toolbar.tsx`). Sem aviso de período atrasado.
- Uma consulta do histórico inteiro (`GET /overtime/`, página a página) alimenta tudo; o pagamento vem de `nextPayment` do forecast. Anda por **mês civil**, não por `periodId`. Horas extras não geram transação; as horas do mês M vão com o salário M+1. Detalhe: `specs/features/06-overtime.md`.

## Profile — `/profile`

- `page.tsx` + `profile-config-finance.form.tsx`; `src/schemas/initial-config.schema.tsx`; guard inicial (`use-initial-config`).
- Hooks `user/user.ts`: `GET /user/me`, `PUT /user/income-and-period`, `/financial-period`. Define `financialDayStart/End` (período financeiro pessoal).

## Infra transversal

- `src/lib/axios-instance.ts` (`customInstance`, Bearer, refresh, formata erro) · `src/lib/cookies.ts` · `src/lib/routes.ts` · `src/lib/env.ts`.
- `src/lib/`: `number.ts` (BRL), `string.ts` (parse moeda), `errors.ts` (`getErrorMessage`/`setFormFieldErrors`), `budget-level.ts`.
- `src/contexts/`: auth/period/theme/index (QueryClient).
- Geração: `kubb.config.ts`, `orval.config.ts`, `openapi.json` → `pnpm generate-hooks`.

## ✅ Contrato I1 consumido — front fechado (R1–R5)

- `pnpm generate-hooks` do json refinado (22 schemas). type-check **0**, lint, `pnpm build` verdes.
- `auth-provider.tsx` → `PostAuthSignIn200`/`AuthSession` (era `AuthResponse` órfão, não exportado no index).
- `initial-config.form.tsx` → `updateUser(getUserMe().data)` direto (drop overrides nullable; getUserMe é fonte de verdade pós-update).
- **R2 Export CSV**: `transactions/export-csv-button.tsx` → `getTransactionsExport()` (text/csv) → Blob download `transacoes-<hoje>.csv`. Botão no Header de `/transactions`.
- **R4 Insights**: rota `(routes)/(private)/insights/page.tsx` + `ROUTES.INSIGHTS` + link sidebar (`Lightbulb`) + `middleware` privateRoutes. `useGetOverviewInsights` → `FinancialInsights` (currentPeriod/trend/allTime/topCategories) via `BaseStats`+`Section`.
- ⚠️ `MonthlySummaryItem & any` em `trend.*`/`allTime.bestMonth` (artefato nullable-$ref) — render defensivo (`?.`/`?? `).

## 🟢 Notas (não bloqueiam)

- Ajustes de consumo durante I1 (type correto, sem tipo à mão): `GET /budgets/`→`BudgetProgress` (`budget-card`/`budget-swiper`/`upsert-budget.form`); `GET /user/financial-periods`→`FinancialPeriodSummary` (`use-periods`); `GET /categories/` não paginado (`categories/page` client-side).
- `@kubb/plugin-zod` removido do `kubb.config.ts` (zod gerado não consumido + quebrava em `allOf:[{$ref},{nullable:true}]`). Forms usam `src/schemas` à mão.

## F1 / F2 — Done

- **F1 Saldo Livre**: seção no dashboard e detalhamento na janela "Como é calculado" do Início via `useGetOverviewForecast` (`ForecastResponse`, `{ freeBalance }` sempre para hoje). Refeito no F21. Detalhe: `specs/features/01-cash-flow-forecast.md`.
- **F2 Alertas**: desde o F21 o back não roda mais o job de alertas de orçamento. `notification-bell.tsx` no Header global (`useGetNotifications` + patch read/read-all). ⚠️ migration back `0004` não aplicada → runtime erra até `db:push`. Detalhe: `specs/features/02-budget-alerts.md`.

- **F3 Assinaturas**: o bloco "Possíveis assinaturas" saiu de `/insights`; o que se repete é sugerido em `/recurring-transactions`. Detalhe: `specs/features/03-subscription-detector.md`.
- **F4 Comparativo**: seção removida em 2026-10-26. Comparativo vs média vem de `useGetOverviewInsights` no painel de `/insights` ("O que mais mudou", `insights/panel-changes.tsx` e `insights/panel-category.tsx`). O F22 substituiu os blocos antigos. Detalhe: `specs/features/04-comparative-insights.md`.

- **F5 Prévias dashboard**: nenhuma no Início hoje. A do comparativo saiu antes, e a de assinaturas em 2026-12-28. O back segue devolvendo `previews` em `GET /overview/dashboard`, sem uso no front. Detalhe: `specs/features/05-dashboard-previews.md`.

## F7 — Done

- **F7 Overtime**: rota `/overtime` (ver seção acima). Detalhe: `specs/features/06-overtime.md`.

## F8 / F9 / F10 — Done (handoff `moneyly-back/specs/front-handoff-f8-f10.md`)

Regen de tipos no commit `5620216` (`Notification.type` virou union com `bill_reminder`/`goal_milestone`; endpoint `from-subscription`).

- **F8 Lembrete de contas**: só render — `notification-bell.tsx` diferencia `bill_reminder` pelo `type` (`CalendarClock`/warn). Detalhe: `specs/features/07-bill-reminders.md`.
- **F9 Milestone de meta**: render `goal_milestone` (`PartyPopper`/income) + `add-value-to-goal.form.tsx` invalida notifications pós add-amount (notificação é síncrona no back). Detalhe: `specs/features/08-goal-milestone-alerts.md`.
- **F10 Converter assinatura**: substituído pelo cadastro em lote das sugestões; o front não chama mais `from-subscription`. Toda escrita de recorrente invalida `recurringDataQueryKeys()` (recorrentes, sugestões, Gastos e Saldo Livre). Detalhe: `specs/features/09-subscription-to-recurring.md`.
- **F22 Rio dos gastos** (2026-12): `/insights` (`insights/river-section.tsx`, `river-chart.tsx`, `insights-panel.tsx`) via `useGetOverviewInsights` (`history[].categories`, `comparable`, `dataThrough`) e `useGetOverviewInsightsPlaces`. Categoria aberta em `?category=` (`insights.history.ts`). Depende do back com esses campos.

## Não implementado / parcial

- Roadmap R/F atual (R1–R5, F1–F10) todo Done no front, incluindo os opcionais do handoff F8–F10 (toast de milestone F9).
- Anotar pro back: schema da resposta do `add-amount` no openapi não expõe `milestones` (ver "Divergência de contrato" em `features/08-goal-milestone-alerts.md`).
