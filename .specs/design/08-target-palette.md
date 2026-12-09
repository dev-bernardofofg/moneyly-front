# 08 — Paleta alvo: lima sobre preto (opção H)

Decisão de 2026-12-09: a marca passa de verde pastel `#89D192` sobre azul-ardósia para **verde-limão sobre preto
quente**. Substitui o estado descrito em `02-foundations.md` (que continua sendo o retrato do que existe hoje). Nada
disto está aplicado no código ainda.

## Por que esta direção

- **Personalidade e vibração** (pedido do dono do produto: moderno e vibrante, não genérico).
- **A marca não se confunde com dinheiro.** O lima (matiz ~74°) fica a ~70° do verde de entrada (`#16a34a`, ~142°), o
  que resolve A9/E em `06-findings.md`: o botão primário não parece mais um estado de "Entrada".
- Neutros quentes (levemente amarelados) combinam com o lima e fogem do cinza-azulado de template.

## Cores

| Papel                           | Claro                      | Escuro                    |
| ------------------------------- | -------------------------- | ------------------------- |
| Fundo da página                 | `#FAFAF5`                  | `#0B0B0B`                 |
| Card / superfície               | `#FFFFFF`                  | `#141414`                 |
| Bloco interno (Saldo Livre)     | `#F2FBC9` (≈ `primary/20`) | `#1B2108` (≈ `primary/8`) |
| Borda                           | `#E8E8DC`                  | `#2A2A22`                 |
| Texto principal                 | `#0B0B0B`                  | `#F7F7EE`                 |
| Texto secundário                | `#5E5E52`                  | `#A3A394`                 |
| Marca (preenchimento)           | `#C6F432`                  | `#C6F432`                 |
| Texto sobre a marca             | `#0B0B0B`                  | `#0B0B0B`                 |
| Marca como texto / ícone / foco | `#4D6B00` (oliva)          | `#C6F432`                 |
| Entrada / Saída (texto)         | `#166534` / `#B91C1C`      | `#4ADE80` / `#F87171`     |
| Entrada / Saída (preenchimento) | `#16A34A` / `#DC2626`      | igual                     |

Semânticas (entrada, saída, informativo, destrutivo) **não mudam**. Cor de marca nunca significa dinheiro.

### Contraste medido (WCAG 2.x)

| Par                                                   | Razão           | Resultado   |
| ----------------------------------------------------- | --------------- | ----------- |
| Texto `#0B0B0B` sobre lima `#C6F432` (botão)          | 15,4:1          | AAA         |
| Texto principal sobre card (claro / escuro)           | 19,7 / 17,1     | AAA         |
| Texto secundário sobre card (claro / escuro)          | 6,6 / 7,2       | AA          |
| Texto secundário sobre bloco interno (claro / escuro) | 6,1 / 6,5       | AA          |
| Oliva `#4D6B00` sobre card / bloco interno / fundo    | 6,1 / 5,7 / 5,9 | AA          |
| Lima sobre card escuro / sobre bloco interno escuro   | 14,4 / 12,9     | AAA         |
| Entrada-forte sobre bloco interno (claro / escuro)    | 6,6 / 9,5       | AA          |
| Saída-forte sobre bloco interno (claro / escuro)      | 6,0 / 6,0       | AA          |
| **Lima `#C6F432` sobre branco**                       | **1,28**        | **reprova** |

A última linha define a regra principal do tema claro.

## Regras de uso

1. **Lima é sempre preenchimento com texto escuro.** Nunca como texto, ícone fino, borda ou anel de foco sobre fundo
   claro (1,28:1, abaixo de 3:1 de componente de UI). No claro, link, ícone de seção, item ativo e anel de foco usam o
   oliva `#4D6B00` (`--primary-strong`, `--ring`). No escuro o lima serve para tudo.
2. **Saldo Livre é neutro.** O valor-herói usa o texto principal; a cor fica só em entrada (verde) e saída (vermelho).
   O destaque da marca aparece no chip "Confiança", no botão primário e no bloco interno.
3. **Um botão primário (lima) por contexto**; o resto em outline com borda de neutro.
4. Barras e gráficos do "período selecionado" deixam de usar `primary` verde-pastel; usar lima no escuro e oliva no
   claro, e as séries `--series-*` continuam para categorias.
5. Mantém-se o teste de contraste (`theme-contrast.test.ts`), ampliado com os pares da tabela acima.

## Mapa de tokens (`globals.css`, HSL sem o `hsl()`)

| Token                                | `:root` (claro)         | `.dark`                  |
| ------------------------------------ | ----------------------- | ------------------------ |
| `--background`                       | `60 33% 97%`            | `0 0% 4%`                |
| `--foreground`                       | `0 0% 4%`               | `60 36% 95%`             |
| `--card` / `--card-foreground`       | `0 0% 100%` / `0 0% 4%` | `0 0% 8%` / `60 36% 95%` |
| `--popover`                          | `0 0% 100%`             | `0 0% 10%`               |
| `--primary`                          | `74 90% 58%`            | `74 90% 58%`             |
| `--primary-foreground`               | `0 0% 4%`               | `0 0% 4%`                |
| `--primary-strong`                   | `77 100% 21%`           | `74 90% 58%`             |
| `--secondary`, `--muted`, `--accent` | `60 21% 93%`            | `60 8% 14%`              |
| `--muted-foreground`                 | `60 7% 35%`             | `60 8% 61%`              |
| `--border`                           | `60 21% 89%`            | `60 11% 15%`             |
| `--input`                            | `60 21% 89%`            | `60 11% 18%`             |
| `--ring`                             | `77 100% 21%`           | `74 90% 58%`             |
| `--sidebar-background`               | igual a `--card`        | igual a `--background`   |
| `--sidebar-primary`                  | `--primary`             | `--primary`              |
| `--sidebar-accent`                   | igual a `--muted`       | igual a `--muted`        |

`--secondary/--muted/--accent`, `--popover` e `--input` são valores **derivados** (não passaram pelo teste de contraste);
conferir ao aplicar. Os tokens `--income*`, `--expense*`, `--info` e `--series-*` ficam como estão. `--destructive` do escuro passou a `0 84.2% 60.2%` (igual ao claro) para o texto preto do botão destrutivo passar 4,5:1; `--highlight` (bloco de destaque, `71 86% 89%` claro e `74 61% 8%` escuro) foi acrescentado.

## Aplicação (ordem sugerida)

1. Trocar os valores no `globals.css` e adicionar `--ring` oliva no claro.
2. Substituir `slate-*` hardcoded por tokens, começando por `Card`, `Section`, `BaseStats`, `Button`, `Header`,
   `BaseSidebar` (ver A1–A5 em `06-findings.md`).
3. Trocar o logo para o monograma "M" (preto sobre lima, ver `10-style-guide.md` seção 5) em `scripts/generate-pwa-icons.js`
   e `public/logo-moneyly.svg`, e regenerar os ícones: `pnpm generate-pwa-icons`.
4. Atualizar `manifest.json` (`theme_color` `#0B0B0B`, `background_color` `#FAFAF5`) e `viewport.themeColor`.
5. Ampliar `theme-contrast.test.ts`, revisar gráficos (regra 4) e capturar as telas de novo.

## Em aberto

- Valores derivados acima (secundário/muted/popover/input).
- ~~Forma do logo novo.~~ Decidido: monograma "M" (D10 em `09-redesign-decisions.md`).
- Se o `Saldo Livre` neutro ainda precisa de um sinal de "positivo/negativo" (hoje a cor faz isso).
