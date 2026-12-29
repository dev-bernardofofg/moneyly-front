# 04 — Layout e padrões de tela

## Shell do app (rotas privadas)

`PrivateLayout` (`components/layouts/private-layout.tsx`) = `InitialConfigGuard` → `SidebarProvider` →
`[BaseSidebar]` + área de conteúdo + `BottomNav`.

```
Desktop (≥ 997 px)                          Mobile (< 997 px)
┌────────┬──────────────────────────┐       ┌──────────────────────────┐
│Sidebar │ Header + navegador       │       │ Header (56 px)       🔔  │
│256 px  ├──────────────────────────┤       ├──────────────────────────┤
│        │                          │       │ Navegador (período/mês)  │
│Rotina  │ Seções / cards em grade  │       │ Seções empilhadas        │
│ Início │                          │       │                     (+)  │ ← FAB
│ Check… │                          │       ├──────────────────────────┤
│Mais    │                          │       │ Início Check Trans Horas Mais│
│ …      │                          │       └──────────────────────────┘
│Usuário │                          │
└────────┴──────────────────────────┘
```

- **Navegação de período ou de mês fica no cabeçalho a partir de 768 px; no celular é a primeira linha do corpo.** No
  cabeçalho a caixa tem no máximo 520 px: `Header showPeriod` para o período (com `PeriodRow` no corpo) ou
  `Header navigatorSlot` para um navegador próprio, como o mês de Horas extras.
- A página (`Fade`, `motion.main`) ocupa `h-screen` com `grid-rows-[auto_1fr]`: header fixo e conteúdo que rola dentro.
- Largura máxima do conteúdo: `100vw − 16 rem` (sidebar aberta) ou `100vw` (recolhida). Não há `max-width` de leitura.
- Conteúdo da página tem padding interno de 16 px; blocos separados por 16 px.
- O app é **só responsivo por troca de shell**: acima de 997 px sidebar, abaixo bottom nav + FAB. Não há um estado
  intermediário (tablet) específico.

## Navegação

Fonte única: `src/components/layout/navigation.ts`.

| Grupo                                         | Itens (rótulo, ícone Lucide, rota)                                                                                                                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rotina (principal; também na bottom nav)      | Início `Home` `/dashboard` · Check-in `CalendarCheck` `/check-in` · Transações `ArrowRightLeft` `/transactions` · Horas Extras `Clock` `/overtime`                                                       |
| Mais (sidebar "Mais"; folha "Mais" no mobile) | Gastos `Lightbulb` `/insights` · Recorrentes `RefreshCcw` `/recurring-transactions` · Contas e cartões `WalletCards` `/accounts` · Categorias `TableProperties` `/categories` · Perfil `User` `/profile` |

Item ativo: barra verde à esquerda (sidebar) / cor `primary-strong` (bottom nav). A rota "Gastos" mantém o caminho
`/insights` (rótulo e rota divergem de propósito).

### Navegação alvo (desktop), decidida em 2026-12-09

O agrupamento atual (Rotina e Mais) vira três grupos por intenção, e o Perfil sai da lista e passa para o card do usuário
no rodapé. Mobile não muda de lógica (ver `09-redesign-decisions.md`, D9).

| Grupo        | Itens                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visão geral  | Início, Gastos                                                                                                                                           |
| Movimentação | Check-in, Transações, Recorrentes, Horas extras                                                                                                          |
| Cadastros    | Contas e cartões, Categorias                                                                                                                             |
| Rodapé       | Botão "Instalar app" (só quando instalável) e card do usuário ("Marina Souza · Perfil e conta"); o card abre o menu com Perfil, Modo claro/escuro e Sair |

Rótulos de grupo em sentence case, 12/500, cor `mu` (sem caixa alta). Item: altura 42, raio 10, ícone 20, texto 15/500.
Ativo: fundo `hv`, texto `tx` 600, ícone `bs` e barra de 3 px em lima na borda esquerda da sidebar. Quando o Perfil está
aberto, o card do usuário recebe borda lima e fundo `hv`. Fonte única continua sendo `navigation.ts`, que passa de dois
arrays (`PRIMARY_NAV_ITEMS`, `MORE_NAV_ITEMS`) para grupos nomeados.

## Anatomia de uma página

1. **Header:** título da página; à direita, sino e ações (`Nova transação`, `Exportar CSV`, `Empresas`…). No mobile as
   ações de criação migram para o FAB.
2. **Navegador de período ou de mês** (quando a tela é filtrada por um): no header; no celular, primeira linha do
   corpo.
3. **Faixa de totais** (`BaseStats` em linha) em Transações e Horas Extras.
4. **Seção principal** (`Section` + `BaseTable` ou grade de cards).
5. **Seções secundárias** em grade de 2 colunas no desktop, 1 no mobile.

## Padrões recorrentes

| Padrão                    | Como aparece                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **CRUD em tabela**        | Tabela paginada; "Nova …" no header abre `BaseDialog` com formulário; editar (verde) e excluir (vermelho) por linha; excluir pede confirmação. |
| **Formulário em diálogo** | Título + descrição curta; tabs quando há variante; campos obrigatórios primeiro; "Mais opções" recolhido; rodapé Cancelar + ação primária.     |
| **Carregamento**          | Skeleton no formato do bloco; valores de `BaseStats` trocam com fade.                                                                          |
| **Erro de bloco**         | Texto muted com `role="alert"` no lugar do bloco; falha de ação vira toast de erro (`getErrorMessage`).                                        |
| **Frescor de dado**       | "sem dados" / "desde 05/11" por conta, link "Informar saldo" / "Corrigir saldo".                                                               |
| **Explicação**            | Valor derivado + botão "Ver como é calculado" (janela) ou link "Ver" para a tela que detalha.                                                  |
| **Ordem de grandeza**     | Barra empilhada (Livre × Faturas) e barras por categoria com % do total e variação vs. média.                                                  |

## Responsividade — o que muda no mobile (375 px, observado)

- Sidebar some; header cai para 56 px; navegação vira barra inferior de 64 px.
- Botões de criação do header viram FAB verde redondo; o rótulo "Nova transação" aparece como pílula no leque.
- Seletor de período quebra o título em duas linhas ("Dezembro 2026 - Janeiro 2027") e mantém o badge "Atual".
- Cards de total ficam lado a lado (2 colunas); Saldo Livre e demais seções empilham em largura total.
- Tabelas: ver `06-findings.md` (comportamento em 375 px não auditado).

## Acessibilidade (o que existe)

Teste de contraste dos tokens semânticos nos dois temas; foco visível por anel; `role="alert"` e `aria-label` nos
estados de erro e carregamento; teclado em `BaseStats` clicável (Enter/Espaço); atalho de sidebar;
`prefers-reduced-motion` atendido por `MotionConfig reducedMotion="user"` nas animações do `motion` e por `motion-safe:`
ou `motion-reduce:` nas transições CSS (exceções em `02-foundations.md`). Lacunas: `viewport` com `maximumScale: 1`
impede zoom por pinça no celular (barreira WCAG 1.4.4).
