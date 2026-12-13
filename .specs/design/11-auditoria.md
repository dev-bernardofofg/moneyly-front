# 11 — Auditoria de superfícies

Lista de tudo que o app mostra ao usuário e o estado de cada item no redesign. Criada em 2026-12-09 depois que o PDF de horas
extras passou batido: a primeira passada olhou só as rotas. Esta lista saiu de uma varredura do código
(`moneyly-front/src` e `moneyly-back/src/modules/notification`). **Antes de dizer que o design está completo, conferir aqui.**

Legenda: **Desenhada** = há quadro no canvas, com texto do código. **Decidida** = só regra escrita. **Pendente** = nada.

## Rotas e telas

| Superfície                                                                                            | Estado                                                                                                | Onde                                     |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Início, Check-in, Transações, Gastos, Horas extras, Recorrentes, Contas e cartões, Categorias, Perfil | Desenhada (escuro revisado renderizado; claro só por leitura)                                         | quadros homônimos                        |
| Entrar e Criar conta                                                                                  | Desenhada                                                                                             | "Entrar" (tweak `tab`)                   |
| Check-in depois do upload                                                                             | Desenhada (revisão)                                                                                   | "Check-in: revisão"                      |
| Configuração inicial (3 etapas)                                                                       | Desenhada (corrigida em 2026-12-09)                                                                   | "Configuração inicial em 3 etapas"       |
| Início e Transações no celular, menu Mais                                                             | Desenhada                                                                                             | quadros mobile                           |
| Gastos, Contas e cartões, Horas extras, Recorrentes, Categorias, Perfil e Check-in no celular         | Desenhada (escuro revisado renderizado)                                                               | quadros "… no celular"                   |
| Tablet (768 a 997 px)                                                                                 | Desenhada só para o Início: sidebar vira trilho de ícones de 76 px. Demais telas seguem a mesma regra | "Início no tablet"                       |
| Página 404                                                                                            | Desenhada (proposta). Não existe `not-found.tsx`: hoje o Next mostra a página padrão sem marca        | "404, menu do usuário e seletor de data" |

## Diálogos e formulários

| Superfície                                                                                                                                                                             | Estado                                                           | Onde                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------- |
| Nova transação (única)                                                                                                                                                                 | Desenhada                                                        | "Nova transação"                         |
| Nova conta ou cartão (conta e cartão), Nova categoria, Nova empresa, Nova hora extra, Nova transferência, Nova recorrente, Exportar transações, Gerenciar empresas, confirmar exclusão | Desenhada (layout da lista de empresas a confirmar no código)    | "Formulários em diálogo"                 |
| Edição de cada um deles                                                                                                                                                                | Decidida: mesmo formulário, título "Editar …", botão "Atualizar" | —                                        |
| Seletor de turno (3 etapas)                                                                                                                                                            | Desenhada                                                        | "Seletor de turno"                       |
| Seletor de data (`BaseDatePicker`, popover com calendário)                                                                                                                             | Desenhada                                                        | "404, menu do usuário e seletor de data" |

## Navegação, menus e feedback

| Superfície                                                                                                     | Estado                         | Onde                                     |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------- |
| Sidebar, barra inferior, FAB, seletor de período, paginação                                                    | Desenhada e decidida           | `04-layout-patterns.md`, `09`            |
| Menu do usuário (card do rodapé do sidebar: Perfil, Modo claro/escuro, Sair) e botão "Instalar app" do sidebar | Desenhada                      | "404, menu do usuário e seletor de data" |
| Menu de ações no cabeçalho do celular, menu Exportar de Horas extras                                           | Desenhada                      | "Sistema"                                |
| Notificações no sino (in-app)                                                                                  | Desenhada com texto do back    | "Notificações"                           |
| Toasts, banner, vazio, erro de bloco, esqueleto                                                                | Desenhada                      | "Estados da interface", manual           |
| Tooltip, abas (Tabs), skeleton por tela                                                                        | Decidida no manual, sem quadro | `10-style-guide.md`                      |

## Sistema, PWA e arquivos gerados

| Superfície                                                                              | Estado                               | Onde                             |
| --------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------- |
| Instalar app, aviso offline, tela de carregamento, página de erro                       | Desenhada                            | "Sistema"                        |
| Gráficos (histórico mensal e gasto por categoria)                                       | Desenhada (proposta chapada)         | "Gráficos"                       |
| PDF de horas extras                                                                     | Desenhada (antes e depois, Outfit)   | "PDF: relatório de horas extras" |
| CSV de transações e de horas extras                                                     | Sem visual, não muda                 | —                                |
| Notificações push (ícone, badge, texto)                                                 | Desenhada; **`bill.png` não existe** | "Notificações push"              |
| Logo, favicon, ícones PWA                                                               | Decidida (M "sobra")                 | `10-style-guide.md` seção 5      |
| `manifest.json`, `browserconfig.xml` (`TileColor` `#000000`), metadados do `layout.tsx` | Decidida: `#0B0B0B` e `#FAFAF5`      | `10-style-guide.md` seção 5      |

## Cores fora de token (varredura de hex no código)

Cada uma precisa de troca quando o redesign for aplicado. A lista é por arquivo, não por ocorrência.

| Arquivo                                                                               | Cores hoje                                                                       | Troca                                                 |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `overtime-report.pdf.tsx`                                                             | `#8AD192 #2B6E33 #EEF8F0 #1F2937 #6B7280 #E5E7EB #F9FAFB`                        | Tabela da D11 em `09`                                 |
| `monthly-history-chart.tsx`                                                           | receita `#89D192 #b8eabe #5aba69` (gradiente), despesa `#ef4444 #f87171 #dc2626` | Receita `#16A34A`, despesa `#DC2626`, barras chapadas |
| `category-expense-chart.tsx`                                                          | `#f43f5e #fb923c #c026d3` (gradiente rosa, laranja e magenta)                    | Lima no escuro, oliva `#4D6B00` no claro, chapado     |
| `layout.tsx`, `manifest.json`, `browserconfig.xml`                                    | `#000000`, `#ffffff`                                                             | `#0B0B0B` e `#FAFAF5`                                 |
| `scripts/generate-pwa-icons.js`, `generate-notification-icons.js`, `logo-moneyly.svg` | gradiente `hsl(127,44%,68%)`, glifo "$"                                          | M "sobra" preto sobre `#C6F432`                       |
| `google-icon.tsx`                                                                     | `#4285F4 #34A853 #FBBC05 #EA4335`                                                | Não muda (marca do Google)                            |
| Muitos `.tsx`                                                                         | `slate-*` e `gray-*` do Tailwind                                                 | `A1` a `A5` em `06-findings.md`                       |

## Bugs encontrados na varredura (fora do escopo do design, a tratar)

1. `bill.png`, `budget.png`, `goal.png` e `spending.png` são enviados pelo back em `push-visual.ts`, mas só `income.png`,
   `expense.png` e `badge.png` existem em `public/icons`. Para o lembrete de fatura (tipo `bill_reminder`, ativo) a notificação
   sai sem ícone grande.
2. A primeira versão do quadro de Configuração inicial contradizia o código (uma tela, texto inventado). Corrigida.
3. Textos de notificação que eu havia escrito no quadro do sino não eram os do back. Corrigidos.

4. Só a tabela de **Transações** tem `mobileCard`. Recorrentes, Horas extras e Categorias mostram a tabela de desktop no celular, com rolagem horizontal. O redesign propõe lista de cards com menu ⋯ nessas três (precisa implementar `mobileCard` nelas).
5. O sidebar do redesign (3 grupos) não tinha o botão "Instalar app" (`InstallPWAButton`) que o sidebar atual tem acima do separador. Acrescentado ao spec.

## O que ainda falta

- Tema claro de **todos** os quadros novos (só o escuro foi revisado renderizado).
- Tablet: só o Início foi desenhado; as outras telas herdam a regra (trilho de 76 px abaixo de 997 px, barra inferior abaixo de 768 px), mas ninguém conferiu tabelas largas em 820 px.
- Edição de cada formulário (decidida, sem quadro).

## Regra daqui para frente

Todo quadro novo parte do código da superfície (rótulos, textos, estados), não de memória ou de captura de tela. Quadro com
trecho não lido leva a marca "a confirmar no código" no próprio quadro.

## Estado da aplicação no código (branch `feat/redesign-visual`)

| Superfície                                                                                                                                                                                                                                                                                | Estado                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Tokens (`globals.css`, claro e escuro, `--ring` oliva, `--primary-strong`, `--highlight`) e `theme-contrast.test.ts`                                                                                                                                                                      | Aplicado                                                                                                    |
| `slate-*`/`gray-*` nos componentes (Card, Section, BaseStats, Button, Header, Badge, tabelas, campos, diálogo, popover, select, sheet, sidebar do shadcn, auth, check-in, setup)                                                                                                          | Aplicado; `base-sidebar.tsx` reescrito                                                                      |
| Saldo Livre neutro e bloco de destaque `--highlight`                                                                                                                                                                                                                                      | Aplicado (saldo negativo segue em `expense-strong`; ver pendência em `08`)                                  |
| Logo, favicon, ícones PWA, `badge.png`, `bill.png`, `manifest.json`, `browserconfig.xml`, `themeColor`                                                                                                                                                                                    | Aplicado                                                                                                    |
| Sidebar em 3 grupos (indicador lateral, 232 px), trilho de 76 px no tablet (768 a 996 px, tooltip), card do usuário com menu, Instalar app, `navigation.ts` em grupos, barra inferior de 68 px e folha Mais com Aparência                                                                 | Aplicado                                                                                                    |
| Paginação fixa (barra no rodapé, itens por página 10/25/50/100 persistido em `?limit=` via `nuqs`, versão celular acima da barra inferior, FAB sobe via `--pagination-offset`)                                                                                                            | Aplicado                                                                                                    |
| Gráficos chapados (receita `#16A34A`, despesa `#DC2626`; categorias oliva no claro e lima no escuro)                                                                                                                                                                                      | Aplicado                                                                                                    |
| PDF de horas extras (D11: cabeçalho claro com filete lima, cartões `#F2FBC9`, tabela `#0B0B0B`, Outfit 400/600/700 em `public/fonts/outfit/` com OFL)                                                                                                                                     | Aplicado; acentos e "–" conferidos no TTF e no PDF gerado, PDF não aberto visualmente                       |
| Sentence case (D4), coluna Data e valor com sinal em Transações (D5), ações de linha discretas com `aria-label` (D6), chips Entrada/Saída em verde e vermelho, valores pequenos em `*-strong`, Saldo Livre neutro em Gastos                                                               | Aplicado                                                                                                    |
| `EmptyState` (tabelas vazias), 404 de marca (`not-found.tsx`, textos são proposta), páginas de erro, tela de carregamento com o logo, faixa offline neutra, sino de notificações (não lida com `--highlight`, título 600, ponto lima; 420 px)                                             | Aplicado                                                                                                    |
| Entrar/Criar conta (tokens, "Cadastrar com Google"), botão da configuração inicial em lima                                                                                                                                                                                                | Aplicado; painel de marca com prévia do Saldo Livre aplicado (valores de ilustração, só a partir de 997 px) |
| Propostas aprovadas: "Tentar de novo" (`BlockError`, refetch nos blocos do Início e de Gastos), card "Resultado do período" (Transações), "≈ R$ por dia · faltam N dias" no Saldo Livre (valor ÷ dias de calendário até `until`, só com saldo positivo), prévia "Período atual" no Perfil | Aplicado                                                                                                    |
| Esqueleto por tela, variação e confiança do Check-in (precisam de projeção do back), preferências de notificação, "Desfazer" no toast                                                                                                                                                     | Não feito: dependem de dado novo do back ou de decisão                                                      |
| Cards no celular com menu ⋯ e folha inferior (D12): Transações, Recorrentes, Horas extras, Categorias e Contas                                                                                                                                                                            | Aplicado (`RowActionButton` troca ícone por ação rotulada dentro da folha)                                  |
| Check-in em 3 passos (stepper, exceções de todos os arquivos num card, arquivos em linhas, resumo antes de confirmar; só "Confirmar check-in" grava). O resumo mostra o Saldo Livre de hoje; o "depois" projetado só existe na tela de conclusão                                          | Aplicado (sem "depois" projetado nem "Confiança": o back não devolve)                                       |
| Cabeçalho de 68 px com o seletor de período (a partir de 768 px; no tablet só uma ação inline, mais de uma vira menu e FAB), `Section` sem ícone nem divisor, tabelas com altura do conteúdo, `PeriodRow` só no celular                                                                   | Aplicado                                                                                                    |
| Recorrentes: grupos Entradas/Saídas, switch Ativo, totais previstos por mês (segunda consulta, limite 100), versão celular. Sem o card "Como funciona" (o texto contradiz o app)                                                                                                          | Aplicado; depende do fix de `includeInactive` no back                                                       |
| Contas: "Saldo em contas" em destaque e botão "Nova transferência" no cabeçalho da seção. Horas extras: contagem de plantões e cards celular com total do mês                                                                                                                             | Aplicado                                                                                                    |
