# 02 — Fundamentos

Fonte: `src/app/globals.css` (tokens), `src/app/layout.tsx` (fonte, metadados), componentes em `src/components`.

> **Paleta em transição:** esta página descreve o estado **atual**. A paleta alvo (lima sobre preto, decidida em
> 2026-12-09) está em `08-target-palette.md`.
>
> **Atenção:** os tokens do `globals.css` e as cores realmente renderizadas **não são a mesma coisa**. A maior parte das
> superfícies usa classes `slate-*` do Tailwind direto, ignorando `--background`, `--card` e `--border`. Esta página
> documenta as duas camadas; a divergência está em `06-findings.md`.

## Cor

### Marca

| Papel                  | Valor                           | Token                  | Uso                                                                   |
| ---------------------- | ------------------------------- | ---------------------- | --------------------------------------------------------------------- |
| Verde da marca         | `hsl(127 44% 68%)` ≈ `#89D192`  | `--primary`            | Botão primário, foco (`--ring` claro), item ativo, ícones de seção    |
| Texto sobre o verde    | `hsl(222 47% 11%)` (azul-noite) | `--primary-foreground` | Branco sobre o verde dá ~1,9:1; por isso o texto é escuro             |
| Verde de texto (claro) | `hsl(127 44% 30%)` (~6:1)       | `--primary-strong`     | Links, ícones e item ativo sobre fundo claro. No escuro = `--primary` |

### Semânticas de transação e estado

| Papel                   | Claro                                                                            | Escuro           | Token                                      |
| ----------------------- | -------------------------------------------------------------------------------- | ---------------- | ------------------------------------------ |
| Entrada (preenchimento) | `#16a34a`                                                                        | igual            | `--income`                                 |
| Saída (preenchimento)   | `#dc2626`                                                                        | igual            | `--expense`                                |
| Entrada (texto pequeno) | `#166534`                                                                        | `#4ade80`        | `--income-strong` (AA garantido por teste) |
| Saída (texto pequeno)   | `#b91c1c`                                                                        | `#f87171`        | `--expense-strong`                         |
| Informativo             | `#2563eb`                                                                        | igual            | `--info`                                   |
| Escala de orçamento     | ok `#22c55e` · atenção `#facc15` · limite crítico `#f87171` · excedido `#ef4444` | igual            | `--ok` `--warn` `--danger` `--critical`    |
| Destrutivo              | `hsl(0 84% 60%)`                                                                 | `hsl(0 74% 46%)` | `--destructive`                            |

Regra: **texto pequeno usa `-strong`; blocos, ícones e badges usam o token base**. Valor de entrada = `text-income-strong`
no Saldo Livre, `text-income` nos cards de total.

### Caminho do dinheiro

| Papel do nó         | Claro              | Escuro             | Token              |
| ------------------- | ------------------ | ------------------ | ------------------ |
| Entrada             | `--income`         | igual              | `--income`         |
| Conta corrente      | `--primary-strong` | `--primary-strong` | `--primary-strong` |
| Caixinha            | `hsl(175 77% 26%)` | `hsl(172 66% 50%)` | `--flow-savings`   |
| Gastos e categorias | `--expense`        | igual              | `--expense`        |
| Faturas             | `hsl(17 88% 40%)`  | `hsl(27 96% 61%)`  | `--flow-bill`      |

A faixa é um degradê entre os tons das duas pontas. Nome e valor vão sempre em texto.

### Séries categóricas de gráfico

Ordem fixa, validada para daltonismo: azul `--series-1`, laranja `--series-2`, verde-azulado `--series-3`, âmbar
`--series-4`, rosa `--series-5` e violeta `--series-6`. Claro e escuro têm valores próprios. No claro, três têm pouco
contraste com o fundo: nome ou etiqueta escritos são obrigatórios. A sobra vai em cinza: `--series-other` ou, em Gastos
("Demais", "Não detalhado" e "Previsto"), `muted-foreground`. Usadas em Gastos (rio das categorias), na composição do
Saldo Livre e nas faturas (segmentos por categoria).

### Neutros (o que a tela mostra de fato)

| Camada           | Claro                        | Escuro                          | Observação                          |
| ---------------- | ---------------------------- | ------------------------------- | ----------------------------------- |
| Fundo da página  | `white`                      | `slate-900`                     | `Fade` (`motion.main`)              |
| Header e sidebar | `slate-50`                   | `slate-800`                     |                                     |
| Card / seção     | `slate-50`/`slate-100`       | `slate-800`                     | `Card`, `Section`, `BaseStats`      |
| Bloco interno    | `primary/10` (Saldo Livre)   | `primary/10`                    | Destaque sobre o card               |
| Borda            | `slate-200`                  | `slate-700`                     | Hardcoded em ~60 lugares            |
| Texto principal  | `slate-950`                  | `white`                         |                                     |
| Texto secundário | `slate-600`                  | `slate-300`                     | Convive com `text-muted-foreground` |
| Botão outline    | `white/95` + borda `primary` | `slate-700` + borda `slate-600` |                                     |

Tokens declarados e **não** usados na prática: `--background`/`--card` escuros (verde quase preto `144 53% 4%` aparece só
nos estados de carregamento e na `BottomNav`), `--sidebar-*` escuros (azul), `bg-card` (0 usos).

## Tipografia

- **Fonte:** Outfit (Google Fonts), pesos 400/500/600/700, `antialiased`. Fallback gerado pelo `next/font`.
- **Números de dinheiro:** sempre `tabular-nums`.

| Papel                     | Classe                                              | Tamanho / peso | Onde                                      |
| ------------------------- | --------------------------------------------------- | -------------- | ----------------------------------------- |
| Título de página (header) | `text-lg font-bold` (`text-base` em 320px)          | 18 px / 700    | `Header`                                  |
| Título de seção           | `text-lg font-bold`                                 | 18 px / 700    | `Section` (ícone `size-5` verde + título) |
| Título de card            | `text-lg font-semibold leading-none tracking-tight` | 18 / 600       | `CardTitle`                               |
| Valor-herói (Saldo Livre) | `text-3xl font-bold tabular-nums`                   | 30 px / 700    | `FreeBalanceSection`                      |
| Valor de totais           | `text-2xl font-bold tabular-nums leading-none`      | 24 / 700       | `BaseStats`                               |
| Corpo / rótulo            | `text-sm` (`font-medium` p/ rótulo)                 | 14 px          | Tabelas, forms, botões                    |
| Apoio                     | `text-xs text-muted-foreground`                     | 12 px          | Descrições, legendas, "Confiança baixa"   |
| Barra de navegação mobile | `text-[10px] font-medium`                           | 10 px          | `BottomNav`                               |

Não há escala tipográfica definida em token; os tamanhos vêm das utilidades do Tailwind.

## Espaçamento e forma

- **Raio base:** `--radius: 0.5rem` → `rounded-lg` 8 px (cards), `rounded-md` 6 px (botões, inputs, badges),
  `rounded-xl` 12 px (bloco do Saldo Livre), `rounded-full` (FAB, avatar, barra de progresso).
- **Padding de card:** `p-4` (header e conteúdo); `BaseStats` usa `p-3`. Entre cards: `gap` de 16 px (grade do Início).
- **Alturas de controle:** botão `h-10` (padrão), `h-9` (sm), `h-8` (xs), `h-11` (lg); input igual ao botão.
- **Breakpoints:** `base` 320 px e `md` **997 px** (customizado, acima do 768 px padrão do Tailwind). Abaixo de 997 px o
  app usa layout mobile (sem sidebar, com `BottomNav`).
- **Sidebar:** 16 rem (256 px) aberta, 3 rem recolhida; 18 rem como sheet no mobile. Atalho `Ctrl/Cmd + B`.

## Elevação

Quase plana: bordas em vez de sombra. `shadow-xs` + `backdrop-blur-xs` nos cards, `hover:shadow-md` só em card clicável,
`shadow-md` no FAB e nos rótulos do speed dial.

## Movimento

- **framer-motion:** `Fade` na página (opacidade, 0,3 s, ease-out); `StaggeredFade` na entrada de seções
  (opacidade + deslocamento de 4 px).
- **CSS:** `transition-colors` nos controles; card clicável sobe `-0.5` (2 px) no hover; FAB com itens em cascata de 50 ms;
  `SwapFade` troca um conteúdo por outro: o antigo sai (0,12 s) e o novo entra (0,25 s).
  `BaseStats` usa ele entre skeleton e valor.
- Keyframes definidos mas pouco usados: `float` (3 s, decoração do login), `accordion-*`.
- **`prefers-reduced-motion`:** animações do `motion` seguem o `MotionConfig reducedMotion="user"`
  (`src/contexts/index.tsx`), que desliga transform e layout e mantém opacidade. Transições CSS com movimento usam
  `motion-safe:` ou `motion-reduce:`. O `globals.css` desliga `animate-in`, `animate-out` e `animate-pulse`.
  Ainda sem tratamento: chevrons (`group-open:rotate-180`) e o polegar do `StatusSwitch`.
- **Armadilha de teste:** com o navegador em segundo plano as animações não avançam e a página parece em branco.

## Ícones e marca

- **Lucide** (`lucide-react`), traço 2 px, `size-4` em botões e `size-5` em títulos de seção; ícones de navegação
  mapeados em `navigation.ts`.
- **Logo:** quadrado arredondado verde com "$" branco + wordmark "Moneyly" (`components/elements/logo.tsx`,
  `public/logo-moneyly.png`). Ícones PWA 192/512 gerados por script.
- Ícone de total: pastilha `size-9 rounded-lg` com `bg-income/10`, `bg-expense/10` ou `bg-info/10`.

## Tema

- `next-themes`, classe `.dark` em `<html>`, padrão do sistema. O estado vive em `localStorage.theme`.
- Seletor de tema: no menu do usuário (sidebar) e na folha "Mais" (mobile).
- `theme-color` e `msapplication-TileColor` do PWA: `#000000` (não corresponde a nenhuma superfície real).
- Barra de rolagem global fina, em pílula, com tokens do tema.
