# 06 — Achados e direção proposta

Inconsistências **medidas** no código e nas telas em 2026-12-09, com a direção sugerida. Nada aqui foi alterado no
código. Cores podem ser redefinidas (decisão do dono do produto, 2026-12-09).

## A. Cor e tema

> Aplicado na branch `feat/redesign-visual` (2026-12-09): resolvidos A1 a A5, A7 a A9, B1, B2, B3, B5, B6, B8 e B9; B7 depois, em 2026-12. Em aberto: A6 (tokens órfãos mantidos), B4 (`size-full` do `Card` ficou; só o blur saiu) e B10. Estado por superfície em `11-auditoria.md`.

| #   | Achado                                                                                                                                                                                                      | Evidência                                                               | Efeito                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| A1  | **Duas paletas escuras.** Os tokens `.dark` (fundo verde quase preto `144 53% 4%`, cartão azul-noite, sidebar azul) quase não aparecem; as telas usam `slate-900/800/700` direto.                           | `getComputedStyle`: header e sidebar `slate-800`; `body` `rgb(5 16 9)`. | Piscada de cor entre o carregamento (fundo verde-escuro) e a página (slate); mudar um token não muda a tela. |
| A2  | **Neutros hardcoded.** ~200 ocorrências de `slate-*` em `.tsx` (`border-slate-200` 33, `dark:border-slate-700` 29, `dark:bg-slate-800` 27, `bg-slate-50` 24…). `bg-card` tem 0 usos.                        | `grep` em `src/`                                                        | Tema só muda editando dezenas de arquivos.                                                                   |
| A3  | **Três tons de superfície clara** para a mesma ideia de "card": `slate-50` (`Card`), `slate-100` (moldura da `Section`), `white/95` (`BaseStats`).                                                          | `card.tsx`, `section.tsx`, `base-stats.tsx`                             | Cards lado a lado com tons diferentes no claro.                                                              |
| A4  | **Texto secundário duplicado:** `text-muted-foreground` (143 usos) convive com `text-slate-600 dark:text-slate-300` (~40).                                                                                  | `grep`                                                                  | Dois cinzas para a mesma função.                                                                             |
| A5  | **Borda base** em `globals.css` aponta para `gray-200`, ignorando `--border`.                                                                                                                               | `@layer base`                                                           | Qualquer borda sem classe explícita sai fora do tema.                                                        |
| A6  | **Tokens órfãos:** `--ok`, `--danger`, `--critical` (0 usos), `--warn` (4), `--sidebar-primary` escuro é azul (`224 76% 48%`) em um app verde. Escala de orçamento ficou de um recurso que o front não usa. | `grep`                                                                  | Ruído e risco de reintroduzir azul/amarelo sem querer.                                                       |
| A7  | **Hex em componentes:** `#f43f5e`, `#ef4444`, `#fb923c`, `#c026d3`, `#89D192`, `#FBBC05`… (gráficos, PDF, ícones).                                                                                          | `grep`                                                                  | Cores fora de qualquer token.                                                                                |
| A8  | **`theme_color` `#000000`** no manifesto e nos metadados; nenhuma superfície do app é preta.                                                                                                                | `manifest.json`, `layout.tsx`                                           | Barra de status do PWA destoa.                                                                               |
| A9  | Verde da marca `#89D192` é pastel: **não serve como texto** sobre claro (por isso `primary-strong`) e dá só ~1,9:1 com branco. Funciona como preenchimento com texto escuro.                                | `globals.css` (comentário)                                              | Quem esquecer `primary-strong` cria texto ilegível.                                                          |

**Direção:** a paleta alvo está decidida em `08-target-palette.md`. Plano de refatoração:

1. Tornar os tokens a única fonte: definir no `:root`/`.dark` os valores que a tela já mostra hoje (ou a nova paleta) para
   `--background`, `--card`, `--muted`, `--border`, `--popover`, `--sidebar-*`, e **trocar as classes `slate-*` por
   `bg-background`/`bg-card`/`bg-muted`/`border-border`/`text-muted-foreground`**. Faz-se por componente base primeiro
   (`Card`, `Section`, `BaseStats`, `Button`, `Header`, `BaseSidebar`) e o resto herda.
2. Escolher **uma** superfície de card por tema e um token de "bloco interno" (hoje `primary/10`).
3. Definir escala de marca (ex.: 50–900 a partir do verde) para hover/pressed/foco em vez de `opacity-70`.
4. Remover da folha de estilo os tokens sem uso, ou mantê-los documentados como "reservados para orçamentos".
5. Alinhar `theme_color` e `background_color` do PWA com a superfície real.

## B. Componentes e interação

| #   | Achado                                                                                                                               | Direção                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| B1  | **Ações de linha pesadas:** editar (verde cheio) e excluir (vermelho cheio) em todas as linhas das tabelas, mesmo peso visual.       | Botões-ícone discretos (`ghost`) com `aria-label`/tooltip; vermelho só no hover ou na confirmação. |
| B2  | `Button` `ghost` e `outline` mudam só de **opacidade** no hover (`hover:opacity-70`); sem estado "pressed" nem fundo de hover.       | Estados por token (hover/active) e contraste de foco consistente.                                  |
| B3  | `Section` tem moldura dupla (wrapper do `StaggeredFade` com borda + `Card border-none`).                                             | Uma moldura só, no `Card`.                                                                         |
| B4  | `Card` tem `size-full` fixo e `backdrop-blur-xs` sem fundo translúcido (blur sem efeito).                                            | Remover `size-full` do padrão; tirar o blur.                                                       |
| B5  | Largura da sidebar repetida à mão no `Fade` (`calc(100vw-16rem)`).                                                                   | Usar a variável do `Sidebar`.                                                                      |
| B6  | Breakpoint `md` = **997 px**: telas de 768–996 px (tablet em pé) recebem o shell mobile.                                             | Avaliar sidebar recolhida em faixa intermediária.                                                  |
| B7  | `maximumScale: 1` bloqueia zoom por pinça (WCAG 1.4.4); sem `prefers-reduced-motion`.                                                | Remover o limite; envolver animações em `MotionConfig reducedMotion="user"`.                       |
| B8  | Lista de **Transações** mostra "Criado em / Atualizado em" mas **não a data da transação** (que é o que o usuário filtra e entende). | Coluna "Data" (e reavaliar se criado/atualizado merecem destaque).                                 |
| B9  | Estado vazio sem padrão confirmado; mensagens de erro de bloco só em texto muted.                                                    | Criar `EmptyState`/`ErrorState` (ícone, frase, ação).                                              |
| B10 | Em dev, `Fade` + `StaggeredFade` + skeleton fazem a tela passar por 3 estados em ~1 s (fundo verde → cartões → valores).             | Reduzir a coreografia; manter só skeleton → valor.                                                 |

## C. Texto e nomenclatura

| #   | Achado                                                                         | Exemplos                                                                                                                   |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| C1  | **Capitalização mista.** Title Case e sentence case convivem.                  | "Horas Extras", "Transação Comum", "Criar Conta", "Criar Transação" × "Contas e cartões", "Nova transação", "Mais opções". |
| C2  | **Grafia de "Check-in".**                                                      | Menu "Check-in", título da página "Check-In".                                                                              |
| C3  | **Sinônimos para a mesma coisa.**                                              | Conta "principal" (lista) × "padrão" (formulário); "Saídas" × "Gastos"; "deletada" (toast) × "excluir".                    |
| C4  | Rótulo de menu e título divergem de propósito, mas o glossário não registrava. | "Gastos" → `/insights` → "Quanto ainda posso gastar".                                                                      |

**Direção:** adotar sentence case em tudo, "Check-in" com `i` minúsculo, um termo por conceito (ver `07-glossary.md`).

## D. Lacunas deste levantamento

- Telas não percorridas até o fim: Início (parte inferior), Check-in após o upload, onboarding, estados vazio/erro,
  tabelas em 375 px, `/auth` Criar Conta, PDF e CSV exportados.
- Tema claro verificado apenas no Início.
- Sem medição de desempenho nem teste com leitor de tela.

## E. Decisões abertas para o dono do produto

1. ~~Manter o verde pastel `#89D192` como cor de marca ou redefinir a paleta?~~ **Decidido (2026-12-09):** marca lima
   `#C6F432` sobre preto quente (`08-target-palette.md`).
2. ~~Escuro: azul-ardósia ou verde-quase-preto?~~ **Decidido:** preto quente `#0B0B0B`/`#141414` (opção H).
3. ~~Valor-herói verde ou neutro?~~ **Decidido:** neutro; cor só em entrada e saída. Falta definir se precisa de um
   sinal para saldo negativo.
4. Tablet: sidebar recolhida entre 768 e 997 px? (aberto)
5. ~~Forma do logo novo~~ **Decidido:** monograma "M" (D10). Valores derivados de `secondary/muted/popover/input` seguem abertos.
