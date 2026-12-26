# 10 — Manual de estilo (cores, tipografia, componentes)

Versão em texto do manual visual do canvas. **Fonte visual:** quadros "Manual: …" do canvas
[Moneyly — redesign das telas](https://claude.ai/artifact/QPFEX4fNS4K9GxkGYxCzZX) (cores, tipografia, componentes 1 de 2
e 2 de 2; todos com o tweak `mode` claro/escuro). Este arquivo é a referência para escrever código. Estado: **alvo**,
já aplicado só o vidro dos cartões (D16). Contexto e justificativas: `08-target-palette.md` e `09-redesign-decisions.md`.

Os tokens do canvas usam siglas curtas (`--bg`, `--card`, `--in`…). A tabela mostra o equivalente no `globals.css`.

## 1. Cores

### Superfícies e texto

| Token (canvas) | `globals.css`                                             | Claro     | Escuro    | Uso                                                            |
| -------------- | --------------------------------------------------------- | --------- | --------- | -------------------------------------------------------------- |
| `bg`           | `--background`                                            | `#FAFAF5` | `#0B0B0B` | Fundo da página                                                |
| `card`         | `--card`                                                  | `#FFFFFF` | `#141414` | Cards, seções, popovers                                        |
| `in`           | `primary/20` (claro), `primary/8` (escuro) sobre `--card` | `#F2FBC9` | `#1B2108` | Bloco de destaque (Saldo Livre, avisos); no máximo um por tela |
| `hv`           | `--muted` (também `--secondary`, `--accent`)              | `#F0F0E4` | `#1C1C19` | Hover, trilhas, cabeçalho de grupo                             |
| `bd`           | `--border`                                                | `#E8E8DC` | `#2A2A22` | Bordas e divisores                                             |
| `sb`           | `--sidebar-background`                                    | `#FFFFFF` | `#0E0E0D` | Sidebar                                                        |
| `tx`           | `--foreground`                                            | `#0B0B0B` | `#F7F7EE` | Texto principal                                                |
| `mu`           | `--muted-foreground`                                      | `#5E5E52` | `#A3A394` | Texto secundário, legendas                                     |

### Marca

| Token | `globals.css`                   | Claro     | Escuro    | Uso                            |
| ----- | ------------------------------- | --------- | --------- | ------------------------------ |
| `br`  | `--primary`                     | `#C6F432` | `#C6F432` | Preenchimento da ação primária |
| `bt`  | `--primary-foreground`          | `#0B0B0B` | `#0B0B0B` | Texto sobre o lima             |
| `bs`  | `--primary-strong` (e `--ring`) | `#4D6B00` | `#C6F432` | Link, ícone, item ativo, foco  |

### Dinheiro e estado

| Token  | `globals.css`      | Claro     | Escuro    | Uso                      |
| ------ | ------------------ | --------- | --------- | ------------------------ |
| `inc`  | `--income-strong`  | `#166534` | `#4ADE80` | Valor de entrada (texto) |
| `exp`  | `--expense-strong` | `#B91C1C` | `#F87171` | Valor de saída (texto)   |
| `incf` | `--income`         | `#16A34A` | `#16A34A` | Preenchimento de entrada |
| `expf` | `--expense`        | `#DC2626` | `#DC2626` | Preenchimento de saída   |
| `info` | `--info`           | `#2563EB` | `#2563EB` | Informativo              |

### Séries de gráfico

`--series-1…5` e `--series-other`, mantidos como estão hoje: claro `#2A78D6 #EB6834 #1BAF7A #EDA100 #E87BA4` e
`#A3A3A3`; escuro `#3987E5 #D95926 #199E70 #C98500 #D55181` e `#737373`. Ordem fixa, validada para daltonismo.

### Contraste medido (WCAG 2.x)

| Par                                        | Razão       |             |
| ------------------------------------------ | ----------- | ----------- |
| Texto `#0B0B0B` sobre lima                 | 15,4:1      | passa       |
| Principal sobre card (claro / escuro)      | 19,7 / 17,1 | passa       |
| Secundário sobre card (claro / escuro)     | 6,6 / 7,2   | passa       |
| Oliva `#4D6B00` sobre card / bloco interno | 6,1 / 5,7   | passa       |
| Lima sobre card escuro                     | 14,4        | passa       |
| **Lima sobre branco**                      | **1,28**    | **reprova** |

### Regras de uso

1. Lima é preenchimento com texto `#0B0B0B`. Nunca texto, ícone, borda ou foco sobre fundo claro.
2. No claro, tudo que é "cor de marca em texto" usa o oliva (`bs`).
3. Verde e vermelho só para dinheiro (entrada e saída). Marca nunca indica positivo ou negativo.
4. Texto pequeno de valor usa `inc`/`exp`; preenchimentos, `incf`/`expf`.
5. Um bloco de destaque (`in`) por tela.
6. Fora da paleta não entra cor nova sem passar por este arquivo.

**Pendência:** `sb` ficou `#0E0E0D` no canvas, enquanto `08-target-palette.md` previa igual a `--background`. Decidir.

## 2. Tipografia

**Fonte:** Outfit (Google Fonts), pesos 400, 500, 600 e 700. O 700 só aparece no "$" do logo. Numerais sempre
tabulares (`font-variant-numeric: tabular-nums`).

| Nome             | Tamanho / linha / peso           | Tracking | Onde                                |
| ---------------- | -------------------------------- | -------- | ----------------------------------- |
| Display          | 64 / 1,02 / 600                  | −0,03 em | Entrar (painel de marca)            |
| Valor-herói      | 64 / 1 / 600                     | −0,02 em | Saldo Livre, desktop                |
| Valor grande     | 44 / 1 / 600                     | −0,02 em | Saldo Livre mobile, valor do modal  |
| Valor de total   | 28 / 1,2 / 600                   | —        | Cards de total                      |
| Título de página | 22 / 1,2 / 600                   | —        | Cabeçalho                           |
| Valor de bloco   | 20 / 1,2 / 600                   | —        | Blocos internos, faturas            |
| Título de seção  | 17 (18 em Gastos) / 1,3 / 600    | —        | Cards e seções                      |
| Corpo            | 15 / 1,5 / 500                   | —        | Linhas, tabelas, campos             |
| Secundário       | 14 / 1,5 / 400, cor `mu`         | —        | Descrições; botões 14/500           |
| Legenda          | 13 / 1,5 / 400, cor `mu`         | —        | Apoio sob valores                   |
| Rótulo           | 12 / 1,2 / 500, caixa alta, `mu` | +0,04 em | Rótulo de card, cabeçalho de tabela |
| Chip             | 12 / 1,2 / 500                   | —        | Chips e badges                      |
| Aba mobile       | 11 / 1,2 / 500                   | —        | Barra inferior                      |

**Dinheiro:** `R$ 19.743,20`; entrada `+ R$ 1.200,00`; saída `− R$ 387,50` (sinal é o menos tipográfico U+2212, com
espaço). **Texto:** sentence case; sem ponto final em rótulo, botão e título; botão é verbo no infinitivo; datas
`05/01`, `05/01/2027`, "Dez 2026 – Jan 2027".

## 3. Componentes

| Componente         | Medidas e regras                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Botão primário     | Altura 40 (34 compacto, 44 formulário, 48 entrada), raio 10 (12 em formulário), padding x 16, 14/500, lima com texto `#0B0B0B`. Um por contexto.                                                                                                                                                                                                                                                                          |
| Botão secundário   | Mesmas medidas; transparente, borda `bd`, texto `tx`.                                                                                                                                                                                                                                                                                                                                                                     |
| Botão de ícone     | 40×40, ícone 18, `aria-label` obrigatório.                                                                                                                                                                                                                                                                                                                                                                                |
| Botão destrutivo   | Confirmação: vermelho cheio (`--destructive`, igual no claro e no escuro) com texto `#0B0B0B`. Ação de linha: ícone sem preenchimento, vermelho só no hover.                                                                                                                                                                                                                                                              |
| Foco               | Anel de 2 px em `bs` com offset de 2 px; vale para todo controle.                                                                                                                                                                                                                                                                                                                                                         |
| Desabilitado       | Opacidade 40%.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Chip               | Altura 24, raio total, 12/500. Variantes: marca (`in`/`bs`), neutro (`hv`/`mu`), entrada, saída, contador (vermelho sólido, texto preto).                                                                                                                                                                                                                                                                                 |
| Campo              | Rótulo 13/500 acima, campo 44 de altura, raio 10, borda `bd`, fundo `bg`. Foco: borda `bs` e halo de 3 px (30%). Erro: borda `exp` e mensagem 13 em `exp`. Somente leitura: fundo `hv`, texto `mu`.                                                                                                                                                                                                                       |
| Select             | Mesmo campo de 44 px. Indicador: chevron-down Lucide de 16 px, traço 2, cor `mu`, a 14 px da borda direita; nunca caractere de seta (⌄, ▾), porque o glifo muda de fonte para fonte. Aberto: campo com estilo de foco, chevron girado 180°, menu com a largura do campo (raio 12, padding 6, sombra flutuante), item de 40 px (raio 8), hover em `hv`, opção atual em `hv` com check em `bs`. Teclado: setas, Enter, Esc. |
| Valor do modal     | `R$` 22 em `mu` + número 44/600, sem caixa.                                                                                                                                                                                                                                                                                                                                                                               |
| Segmentado         | Contêiner raio 12, padding 4; item altura 32, raio 9. Filtro: ativo em lima. Tamanho de página: ativo em `hv`.                                                                                                                                                                                                                                                                                                            |
| Toggle             | 40×22, raio total; ligado em lima com bolinha `#0B0B0B`.                                                                                                                                                                                                                                                                                                                                                                  |
| Ícones             | Lucide, traço 2, 18 px (22 na barra inferior), herdam a cor. Mapa de ícones por rota em `navigation.ts`.                                                                                                                                                                                                                                                                                                                  |
| Card               | Raio 16, vidro (utilitário `glass`): borda clara, sombra e desfoque de 18 px (medidas em "Cartão de vidro"); padding 22–28. Destaque usa `in`, sem vidro. Card de total: rótulo + valor 28/600.                                                                                                                                                                                                                           |
| Tabela             | Cabeçalho 40–44 em caixa alta; linha 52–56; categoria em chip neutro; valor à direita com sinal e cor; ações como ícones sem preenchimento.                                                                                                                                                                                                                                                                               |
| Sidebar            | 232 px, padding 22/14. Grupos Visão geral, Movimentação e Cadastros com rótulo 12/500 em `mu`, sentence case. Item altura 42, raio 10, ícone 20, texto 15/500. Ativo: fundo `hv`, texto `tx` 600, ícone `bs` e barra de 3 px lima na borda esquerda. Rodapé: card do usuário (avatar, nome, "Perfil e conta", chevron) com borda `bd`; com o Perfil aberto, borda lima e fundo `hv`. Detalhes em `04-layout-patterns.md`. |
| Barra inferior     | 68 px; ícone 22 + rótulo 11/500; ativo em `bs`.                                                                                                                                                                                                                                                                                                                                                                           |
| Seletor de período | Altura 40–44, raio 10–12: ‹ período chip "Atual" ›.                                                                                                                                                                                                                                                                                                                                                                       |
| Paginação          | Barra fixa no rodapé (76 px): intervalo, páginas, itens por página. Ver `09-redesign-decisions.md`.                                                                                                                                                                                                                                                                                                                       |
| Toast              | Card com ícone de 20 px (lima = sucesso, vermelho = erro) + texto 14.                                                                                                                                                                                                                                                                                                                                                     |
| Banner             | Card `in`, título 15/500, apoio 13, ação secundária à direita.                                                                                                                                                                                                                                                                                                                                                            |
| Erro de bloco      | Texto 14 em `mu`, `role="alert"`; ação em toast quando falhar.                                                                                                                                                                                                                                                                                                                                                            |
| Esqueleto          | Barras de 12 px, raio 6, `hv`, no formato do conteúdo.                                                                                                                                                                                                                                                                                                                                                                    |
| Estado vazio       | Card tracejado, ícone em pastilha `in`, título 17/600, uma linha de apoio, ação primária e secundária.                                                                                                                                                                                                                                                                                                                    |
| Diálogo            | Raio 20, padding 22–26, fundo escurecido a 60%; título 20–22/600; rodapé Cancelar + ação primária; fecha com confirmação se houver alteração.                                                                                                                                                                                                                                                                             |

### Cartão de vidro

Valores do `globals.css`. Decisão D16 (`09-redesign-decisions.md`).

| Medida                           | Claro        | Escuro        | Token                |
| -------------------------------- | ------------ | ------------- | -------------------- |
| Fundo                            | branco a 86% | branco a 5,5% | `--glass-bg`         |
| Borda                            | `bd`         | branco a 14%  | `--glass-border`     |
| Divisores dentro do vidro        | `bd`         | branco a 10%  | `--glass-divider`    |
| Sombra interna (`inset 0 1px 0`) | branco a 60% | branco a 12%  | `--glass-shadow`     |
| Sombra externa (`0 10px 30px`)   | preto a 5%   | preto a 35%   | `--glass-shadow`     |
| Borda do bloco de destaque       | `bd`         | lima a 22%    | `--highlight-border` |
| Brilho de fundo                  | lima a 10%   | lima a 12%    | `--glow`             |

- O brilho é `radial-gradient(60rem 40rem at top left, …, transparent 70%)` no `body`. No escuro, acima de 14% o
  texto de despesa reprova em AA sobre o vidro.
- Sem `backdrop-filter` ou com `prefers-reduced-transparency`: fundo `--card` sólido, sem desfoque.
- Vidro dentro de vidro não tem fundo, sombra nem desfoque. Dentro de diálogo, o `glass` é sólido.
- Nunca em elemento com descendente `position: fixed`: o desfoque prende o filho ao cartão.
- Diálogos, menus, toasts, campos, sidebar e barra inferior continuam sólidos.

**Medidas:** raios 6, 10, 12, 16, 20 e total. Espaçamento 4, 8, 12, 16, 20, 24, 28. Sombra só no cartão de vidro, em elementos
flutuantes (`0 8px 28px rgba(0,0,0,.35)`) e na barra fixa (`0 -12px 32px rgba(0,0,0,.25)`). Pontos de quebra: 320 (base) e 997
(sidebar aparece). Alvo mínimo de toque 40 px.

## 5. Marca, logo e ícones (alvo)

**Decisão D10** (`09-redesign-decisions.md`): **M "sobra"**, de traço único, preto sobre lima, sem gradiente. A perna direita
fica curta e solta, com um ponto embaixo: o vazio é o "livre para gastar".

| Item         | Regra                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Glifo        | Traço: `M5 19V6l7 8 7-8v7` (24 unidades). Ponto: círculo cheio em (19, 18), raio 1,7 (2,1 em 32 e 16 px). Pontas e quinas arredondadas (`stroke-linecap` e `stroke-linejoin` `round`).                                                                                                                       |
| Cores        | Quadrado `#C6F432`; glifo e ponto `#0B0B0B`. Invertido (glifo lima sobre `#0B0B0B`) só dentro do painel lima de Entrar.                                                                                                                                                                                      |
| Proporção    | Traço e ponto juntos ocupam cerca de **54% da largura** do ícone (caixa de 17 unidades, `viewBox="3.65 4 17 17"` com `overflow="visible"`, a 58% do quadrado; o `4.3` original cortava 0,7 unidade da perna esquerda e deixava o glifo fora do centro). Fica dentro da zona segura de 80% do ícone maskable. |
| Traço        | 10% da largura do ícone a partir de 48 px (2,8 unidades); **12% em 32 px** (3,4); **14% em 16 px** (3,9), para o favicon não afinar. O ponto cresce junto (raio 2,1).                                                                                                                                        |
| Atenção      | De longe pode ser lido como "M!" (exclamação). Se isso incomodar, a alternativa é o M com moeda (variação 3). Validar no favicon de 16 px real, na aba.                                                                                                                                                      |
| Quadrado     | Arredondado 17,2% (marca, `icon.png`, `logo-moneyly.png`); sem raio nos ícones maskable de 192 e 512 (a máscara do sistema recorta).                                                                                                                                                                         |
| Wordmark     | "Moneyly" em Outfit 600, 20 px no sidebar, tracking −0,01 em, ao lado do quadrado de 32 px.                                                                                                                                                                                                                  |
| Cores do app | `theme_color` `#0B0B0B` e `background_color` `#FAFAF5` em `manifest.json`; `viewport.themeColor` e `msapplication-TileColor` `#0B0B0B` em `layout.tsx`.                                                                                                                                                      |

**Arquivos que mudam no app (nada aplicado ainda):**

- `scripts/generate-pwa-icons.js`: trocar o gradiente e o glifo "$" por cor lima chapada e o "M" acima; gera `src/app/icon.png`,
  `public/logo-moneyly.png`, `public/icon-192x192.png`, `public/icon-512x512.png` e `src/app/favicon.ico` (16, 32 e 48).
- `public/logo-moneyly.svg` e `components/elements/logo.tsx`: mesmo desenho.
- `scripts/generate-notification-icons.js`: o `badge.png` (96 px, silhueta branca em fundo transparente) hoje desenha o "$" (`DOLLAR`); passa a ser a silhueta do M "sobra". **Não mudam:** `income.png` e `expense.png` (verde e vermelho de dinheiro).

**Alternativas guardadas no canvas** (quadros "Logo e favicon", "Logo: M diferenciado" e "Logo: M, segunda rodada"):
"$" preto sobre lima, "$" lima sobre preto, e as variações do M com moeda, gráfico, minúsculo, onda, "sobra", sólido, angular,
vazado, com setas, crescente e na moeda.

## 6. Como usar este manual

- Antes de criar componente ou classe: procurar aqui e no quadro do canvas. Valor que não está aqui é decisão a registrar.
- Aplicar no código: tokens primeiro (`08-target-palette.md`, mapa em HSL), depois `Button`, `Card`/`Section`,
  `BaseStats`, `Header`, `BaseSidebar` (`06-findings.md`, A1–A5).
- Mudou o manual no canvas → atualizar este arquivo na mesma sessão, e vice-versa.
