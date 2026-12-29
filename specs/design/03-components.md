# 03 — Componentes

Base: shadcn/ui (copiado em `src/components/ui`, não editar por ferramenta) + componentes de produto em
`src/components/*`. Antes de criar componente novo, procurar o análogo aqui.

## Primitivos (`src/components/ui`)

| Componente                                         | Variantes / tamanhos                                                                                                                             | Notas                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `Button`                                           | `default` (verde), `destructive`, `outline`, `secondary`, `ghost`, `link`, `input` · `xs` h-8, `sm` h-9, `default` h-10, `lg` h-11, `icon` 40×40 | `outline` e `input` usam `slate` fixo. `link` usa `primary-strong`. Foco: anel `ring` 2 px com offset.               |
| `Card` (+ Header/Title/Description/Content/Footer) | —                                                                                                                                                | `rounded-lg`, borda `slate`, `shadow-xs`. Header e content com `p-4`. Descrição `text-xs` muted.                     |
| `Badge`                                            | `default`, `secondary`, `destructive`, `outline`                                                                                                 | Pastilha `text-xs`, `rounded-md`. Status "Atual", "Ativo", "Pendente", "Padrão" usam variantes ad hoc em cima desta. |
| `Dialog` / `Sheet`                                 | —                                                                                                                                                | Dialog central para formulários; Sheet de baixo para "Mais" no mobile.                                               |
| `Select`, `Input`, `Textarea`, `Label`, `Form`     | —                                                                                                                                                | Sempre via wrappers `Base*` com react-hook-form.                                                                     |
| `Tabs`                                             | —                                                                                                                                                | Alternância "Transação Comum / Recorrente" e "Entrar / Criar Conta". Aba ativa verde preenchido.                     |
| `Calendar` / `Popover`                             | —                                                                                                                                                | react-day-picker.                                                                                                    |
| `Breadcrumb`                                       | —                                                                                                                                                | Trilha do caminho do dinheiro, em Contas.                                                                            |
| `Tooltip`, `DropdownMenu`, `Avatar`, `Separator`   | —                                                                                                                                                |                                                                                                                      |
| `Skeleton`                                         | —                                                                                                                                                | Bloco `animate-pulse`; sempre com o tamanho do conteúdo final.                                                       |
| `Progress` / `LinearProgress`                      | —                                                                                                                                                | Limite do cartão, orçamento.                                                                                         |
| `Sonner`                                           | —                                                                                                                                                | Toast `richColors`, posição `bottom-center`, com botão de fechar.                                                    |
| `Sidebar`                                          | —                                                                                                                                                | Estado persistido em cookie `sidebar_state` (7 dias).                                                                |
| `CurrencyInput`                                    | —                                                                                                                                                | Máscara BRL; valor em centavos.                                                                                      |
| `Table`                                            | —                                                                                                                                                | Tabela crua; o produto usa `BaseTable`.                                                                              |

## Componentes de produto

### Contêineres

| Componente           | Arquivo                          | Descrição                                                                                                                                                                                                                                                     |
| -------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Section`            | `cards/section.tsx`              | Bloco padrão de página: moldura + cabeçalho com ícone verde `size-5` e título `text-lg font-bold` separado por borda, conteúdo com `pt-4`. Entra com `StaggeredFade`. É o contêiner mais usado.                                                               |
| `BaseCard`           | `cards/base-card.tsx`            | Card com título, descrição opcional, rodapé opcional; conteúdo rolável.                                                                                                                                                                                       |
| `FreeBalanceSection` | `cards/free-balance-section.tsx` | Herói do Saldo Livre (ver abaixo).                                                                                                                                                                                                                            |
| `BaseStats`          | `stats/base-stats.tsx`           | Card de total: rótulo `text-sm` muted + pastilha de ícone; valor `text-2xl bold`; legenda. Variantes `default` (entrada, verde), `secondary` (info, azul), `destructive` (saída, vermelho). Clicável opcional (sobe 2 px, borda `primary/40`, `role=button`). |

### Saldo Livre (peça central)

Dentro de uma `Section` ("Saldo Livre", ícone carteira): bloco `rounded-xl bg-primary/10 p-4` com

1. valor `text-3xl bold` (verde-forte; vermelho-forte se negativo) e "até dd/MM" abaixo;
2. linha de frescor das contas (`describeFreshness`);
3. lista de definição: "Próximo pagamento" (salário + horas) e "Já comprometido depois";
4. rodapé: ícone medidor + "Confiança baixa/média/alta" e botão "Ver como é calculado" (abre a janela "Como é calculado");
5. ações: botão primário "Fazer check-in" e outline "Registrar horas" (abre diálogo). Variante `compact` esconde 2 e 5.

Estados: carregando (2 skeletons), erro (`role=alert`, texto muted).

### Navegação e shell

| Componente                          | Arquivo                       | Descrição                                                                                                                                                                                     |
| ----------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseSidebar`                       | `layout/base-sidebar.tsx`     | Desktop. Logo, grupos "Rotina" e "Mais", item ativo com barra vertical verde de 4 px à esquerda, texto/ícone `primary-strong`; rodapé com usuário (avatar, nome, e-mail) e menu (tema, sair). |
| `BottomNav`                         | `layout/bottom-nav.tsx`       | Mobile. 4 itens principais + "Mais" (abre `Sheet` com o restante, tema e sair). Altura 64 px, ícone `size-5`, rótulo 10 px; ativo `primary-strong`.                                           |
| `Header`                            | `layout/header.tsx`           | `h-14` mobile / `h-16` desktop. Gatilho da sidebar, título `text-lg bold`, sino de notificações, ações da página (desktop) ou ações mobile.                                                   |
| `FabSpeedDial`                      | `layout/fab-speed-dial.tsx`   | Mobile. Botão redondo verde 56 px no canto inferior direito (`bottom 72 px`); abre leque de ações com rótulo em pílula.                                                                       |
| `PeriodNavigator`                   | `layout/period-navigator.tsx` | Setas ‹ › (toque de 44 px abaixo de `md`) + seletor do período + badge "Atual". Skeleton próprio.                                                                                             |
| `NotificationBell`                  | `notifications/`              | Sino com contador vermelho (`9+`) e popover de notificações.                                                                                                                                  |
| `LoadingScreen`, `OfflineIndicator` | `layout/`, `elements/pwa/`    | Estados de app.                                                                                                                                                                               |

### Dados

| Componente        | Arquivo                     | Descrição                                                                                                                                                                                                   |
| ----------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseTable`       | `tables/base-table.tsx`     | Tabela TanStack. Cabeçalho `text-sm` muted, linhas com divisor, coluna "Ações" com botões ícone (editar verde, excluir vermelho, ativar/pausar neutro). Paginação com "Total de N ocorrências · 1–10 de N". |
| Badge de tipo     | nas tabelas                 | "Entrada" (fundo `income`, ícone seta ↗) e "Saída" (fundo `expense`, seta ↘), branco sobre o fundo.                                                                                                         |
| `TransactionItem` | `list/transaction-item.tsx` | Linha de "Transações recentes": nome do lançamento e categoria embaixo.                                                                                                                                     |
| `Pagination`      | `pagination/`               | Botões ‹ 1 2 › com página ativa verde, dentro do fluxo da página. **Alvo:** barra fixa no rodapé com itens por página (`09-redesign-decisions.md`).                                                         |
| `MoneyFlowChart`  | `(private)/accounts/`       | Sankey em SVG próprio com `motion`: nomes e faixas são botões (Tab, Enter e Espaço). Local à tela de Contas.                                                                                                |

`BaseTable` é um container (`@container`): coluna que some por largura usa `@min-[…]:table-cell`, não a largura da
tela. Coluna com `sort` vira botão no cabeçalho, com `aria-sort`. `mobileGroupHeader` agrupa só os cartões do celular.

`RowActionsMenu` (`tables/row-actions-menu.tsx`) aceita `triggerClassName`, para o "⋯" de 44 px dos blocos de Contas.

"Tentar de novo" (`BlockError`, `states/block-error.tsx`) tem 44 px de altura abaixo de `md` e 36 px acima.

Compartilhados entre Faturas, Contas e Transações: `limitUsedPct` (`cards/card-limit.helpers.ts`),
`FN_UTILS_NUMBERS.shortAmount` (`lib/number.ts`), `transactionsHref` e `cardBillsHref` (`lib/search-params.ts`) e os
textos de limite e fatura indisponível (`constants/card-bills.constant.ts`).

### Formulários (react-hook-form + zod)

`BaseForm`, `BaseInput` (tipos texto, senha com olho, `money` com prefixo "R$" e máscara), `BaseSelect`,
`BaseTextarea`, `BaseDatePicker`, `BaseShiftPicker` (turno de horas extras), `DialogFormFooter` (Cancelar secundário +
ação primária). Rótulo acima do campo, placeholder "Ex: …", erro abaixo do campo. Seção "Mais opções" recolhível para
campos secundários.

`BaseDialog` (`portals/`): título, descrição, corpo; **bloqueia o fechamento com formulário sujo** e pede confirmação
(`useDialogCloseGuard`): a pergunta é o `DiscardDialog`, com "Continuar editando" e "Descartar".

### Feedback

- **Toast** (Sonner) para sucesso e erro de ação ("Login realizado com sucesso").
- **Banner dispensável** com ícone de checklist e chevron ("Deixe o Moneyly completo"), com ✕.
- **Aviso inline** em linha de card com ícone e "Ver" ("Gastos 235% acima da média").
- **Erro de bloco:** texto muted com `role="alert"`; o resto da página segue funcionando.
- **Vazio:** não auditado. No Início, blocos sem dados mostram texto muted ("Não foi possível carregar…") e o Saldo
  Livre diz "sem dados" por conta; falta confirmar se há um componente de estado vazio padrão.

## Convenções de composição

- Botões de ação de linha são só ícone; precisam de `aria-label`.
- Verde preenchido = ação primária ou estado ativo; vermelho preenchido = excluir ou saída; nunca os dois no mesmo
  grupo sem ícone/rótulo que os distinga.
- Cards lado a lado em grade; `Section` ocupa a coluna inteira (`size-full`).
