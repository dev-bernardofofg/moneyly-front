# 09 — Redesign: decisões e telas

Registro do redesign de 2026-12-09, feito em um canvas de Design (12 telas, claro e escuro) sobre a paleta alvo
`08-target-palette.md`. O canvas é a referência visual; este arquivo é a referência de decisão. Na data do canvas, nada disto estava no
código do app; os cartões de vidro (D16) já estão.

- **Canvas:** [Moneyly — redesign das telas](https://claude.ai/artifact/QPFEX4fNS4K9GxkGYxCzZX)
- **Telas:** Início, Check-in, Transações, Gastos, Horas extras, Recorrentes, Contas e cartões, Categorias, Perfil,
  Entrar, modal Nova transação, Início no celular.
- **Dados:** conta fictícia; valores de exemplo, não do produto.
- **Tweaks no canvas:** `mode` (dark/light) em todas as telas; `perPage` (10/25/50/100) em Transações e Categorias.

## Decisões fechadas

| #   | Decisão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Onde vale                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| D1  | Paleta lima sobre preto (`08-target-palette.md`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | todas                                       |
| D2  | Saldo Livre **neutro**; cor só em entrada (verde) e saída (vermelho)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Início, Gastos, Entrar                      |
| D3  | Lima só como preenchimento com texto `#0B0B0B`; texto/ícone/foco de marca no claro = oliva `#4D6B00`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | todas                                       |
| D4  | Sentence case em todo texto; "Check-in" com `i` minúsculo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | todas                                       |
| D5  | Transações ganha coluna **Data** (hoje só mostra criado/atualizado)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Transações                                  |
| D6  | Ações de linha discretas (ícone sem preenchimento, `aria-label`) em vez de verde e vermelho cheios                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | tabelas                                     |
| D7  | Paginação fixa no rodapé com seletor de itens por página (abaixo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | listas paginadas                            |
| D8  | Card principal da tela usa o fundo de destaque (`--in`, lima escurecido)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Início, Gastos, Contas, Check-in            |
| D9  | Sidebar no estilo "indicador lateral" (fundo neutro, ícone lima, barra de 3 px), com **três grupos por intenção** (Visão geral, Movimentação, Cadastros) e Perfil no card do usuário. O agrupamento Rotina e Mais, que misturava assuntos, foi descartado. Opções comparadas no canvas ("Sidebar: três opções" e "Sidebar: agrupamento").                                                                                                                                                                                                                                                    | Sidebar desktop (as 10 telas e o manual)    |
| D10 | Logo e favicon: **M "sobra"**, preto `#0B0B0B` sobre quadrado lima `#C6F432`, sem gradiente. É um M de traço único cuja perna direita fica curta e solta, com um ponto embaixo: o espaço vazio representa o "livre para gastar", ideia central do produto. Escolhido entre 3 propostas de logo e 11 variações do M (gráfico, minúsculo, com moeda, onda, "sobra", sólido, angular, vazado, com setas, crescente, na moeda); as demais ficam no canvas como alternativas. Escolha inicial foi o M simples (B) e foi corrigida pelo dono do produto para a "sobra" (variação 5) em 2026-12-09. | Marca, favicon, ícones PWA, sidebar, Entrar |

**Mobile (D9):** a barra inferior continua com Início, Check-in, Transações e Horas; "Mais" abre a folha com Gastos,
Recorrentes, Contas e cartões, Categorias e Perfil. A diferença de lógica entre as duas navegações é intencional: o celular
prioriza o ritual do dia a dia.

## Paginação (D7)

Pedido do dono do produto: a paginação deve ficar fora da tabela, sempre à mão, sem precisar rolar até o fim, e permitir
escolher quantos itens ver. Três variações flutuantes foram testadas (pílula central, trilho lateral, cartão no canto)
e **descartadas**; a escolhida é uma barra fixa no rodapé.

**Anatomia (altura 76 px, largura da área de conteúdo, sem tocar a sidebar):**

| Zona     | Conteúdo                                                                                                  |
| -------- | --------------------------------------------------------------------------------------------------------- |
| Esquerda | "Mostrando **1–10** de **124** transações" (texto secundário; números em texto principal, peso 600)       |
| Centro   | ⏮ ‹ páginas › ⏭ — botões fantasma 40×40, raio 12, ícones Lucide `chevrons-left/left/right/chevrons-right` |
| Direita  | "Itens por página" + controle segmentado **10 · 25 · 50 · 100** (opção ativa em `--hv`, peso 600)         |

**Visual:** fundo `--card` a 84% com `backdrop-filter: blur(14px)`, borda superior `--bd`, sombra `0 -12px 32px
rgba(0,0,0,.25)`. Página ativa em lima `#C6F432` com texto `#0B0B0B` (quadrado 40 px, raio 12); demais páginas sem
preenchimento. A tabela rola por trás da barra.

**Comportamento:**

- Lista de páginas: até 5 páginas, todas visíveis; acima disso, `1 … (atual−1) atual (atual+1) … N`. O canvas só
  mostra a página 1 (`1 2 3 … N`); a regra acima é a definição.
- Trocar "Itens por página" volta para a página 1 e recalcula intervalo, total e número de páginas.
- A escolha de itens por página deve persistir (sugestão: query string via `nuqs`, já usado no projeto, ou
  `localStorage`); padrão 10.
- O conteúdo da página ganha `padding-bottom` de 96 px para a barra não cobrir a última linha.
- Com uma página só, a barra continua visível (o seletor de itens por página ainda faz sentido); setas desabilitadas.
- Acessibilidade: `<nav aria-label="Paginação">`; cada botão de ícone com `aria-label` ("Primeira página", "Página
  anterior", "Próxima página", "Última página"); página atual com `aria-current="page"`; alvo mínimo 40 px.

**Implementação no app (quando for aplicar):**

- Componente: evoluir `src/components/pagination/pagination.tsx` (hoje: `page`, `limit`, `total`, `onPageChange`; some
  quando há ≤ 1 página; janela deslizante de 5; texto "Total de N ocorrências"). Acrescentar `onLimitChange`,
  `limitOptions` e primeira/última página.
- Posição: `fixed bottom-0 right-0` com `left` igual à largura da sidebar (variável do `Sidebar`; `0` quando recolhida
  ou no mobile). Na versão atual do canvas, o equivalente é `position: absolute` dentro do quadro.
- API: `GET /transactions/`, `/categories/`, `/recurring-transactions/` e `/overtime/` já aceitam `page` e `limit`;
  `/overtime/` limita `limit` a 100, o que cobre a maior opção (100). Nenhuma mudança de contrato necessária.
- Telas afetadas: Transações, Categorias, Recorrentes, Horas extras (as duas últimas ainda não têm o componente no
  canvas).

**Em aberto:** versão mobile da barra (sugestão: ‹ "Página 1 de 13" › e o seletor num menu, acima da `BottomNav`, que
tem 64 px); onde a barra fica nas telas com FAB.

## Propostas novas (não existem no app hoje)

Itens inventados no canvas. Precisam de aprovação do dono do produto antes de virarem trabalho.

| Item                                                 | Onde                          | Observação                                                                                                                            |
| ---------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| "≈ R$ 731 por dia" e "faltam 27 dias" no Saldo Livre | Início, Início mobile, Entrar | Saldo Livre ÷ dias até o próximo pagamento (hoje 09/12 até 05/01 = 27 dias; R$ 19.743,20 ÷ 27); confirmar regra de cálculo com o back |
| Card "Resultado do período" (entradas − saídas)      | Transações                    | Derivável do que a tela já tem                                                                                                        |
| Passos "Enviar / Revisar / Confirmar"                | Check-in                      | O fluxo já existe; só o indicador é novo                                                                                              |
| Card "Antes e depois" do Saldo Livre                 | Check-in                      | Já descrito em `03-ui-model.md` ("mostra o Saldo Livre antes e depois"); layout novo                                                  |
| Prévia "Período atual: 05/12 a 04/01"                | Perfil                        | Derivável das duas datas do formulário                                                                                                |
| Cards de total "Entradas/Saídas previstas por mês"   | Recorrentes                   | Soma dos recorrentes ativos                                                                                                           |
| "Gasto no período" por categoria                     | Categorias                    | Reaproveita dados de Gastos                                                                                                           |
| Notificações com opções de ativar/desativar          | Perfil                        | Depende de preferências no back; hoje não existe                                                                                      |
| Painel de marca com prévia do Saldo Livre            | Entrar                        | Só visual                                                                                                                             |

## PDF de horas extras (D11)

Quadro "PDF: relatório de horas extras" no canvas, com **antes e depois** lado a lado e os mesmos dados. Fonte do código:
`src/app/(routes)/(private)/overtime/overtime-report.pdf.tsx` (react-pdf, A4, Helvetica, cores em hex porque o PDF não lê CSS).

Hoje: faixa verde-escura (`#2B6E33`) com logo e "Moneyly" em branco, filete verde (`#8AD192`), cards verde-claros com valor
verde, tabelas com cabeçalho verde-escuro, linha de total verde-clara e rodapé "Gerado pelo Moneyly em … · Página X de Y".

**Decisão (D11):** o PDF é papel, então fica **claro**, não escuro. A estrutura e o conteúdo não mudam; muda só a identidade.

| Elemento                             | Hoje                                           | Proposta                                                                                 |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Cabeçalho                            | Faixa `#2B6E33`, texto branco                  | Fundo branco, texto `#0B0B0B`, filete lima `#C6F432` de 4 pt embaixo; economiza tinta    |
| Logo                                 | "$" branco sobre `#8AD192`                     | M "sobra" preto sobre lima (vem de `logo-moneyly.png`, regenerado pelo script de ícones) |
| Cards                                | Fundo `#EEF8F0`, valor verde `#2B6E33`         | Fundo `#F2FBC9`, valor `#0B0B0B` (valor neutro, como no app)                             |
| Título de seção                      | Verde `#2B6E33`                                | `#0B0B0B`                                                                                |
| Cabeçalho de tabela                  | Fundo `#2B6E33`, texto branco                  | Fundo `#0B0B0B`, texto branco                                                            |
| Linhas alternadas                    | `#F9FAFB`                                      | `#FAFAF5`                                                                                |
| Linha de total                       | Fundo `#EEF8F0`, filete `#8AD192`, texto verde | Fundo `#F2FBC9`, filete lima, texto `#0B0B0B`                                            |
| Texto principal / secundário / linha | `#1F2937` / `#6B7280` / `#E5E7EB`              | `#0B0B0B` / `#5E5E52` / `#E8E8DC`                                                        |
| Fonte                                | Helvetica                                      | **Outfit** (decidido em 2026-12-09)                                                      |

Regra do lima no papel: só como filete, quadrado do logo e fundo do card/total; **nunca como texto** (1,28:1 sobre branco).
Contraste do secundário `#5E5E52`: 6,6:1 sobre branco e 6,1:1 sobre `#F2FBC9`.

**Para aplicar no código:**

- Trocar as constantes do topo do arquivo (`BRAND`, `BRAND_DARK`, `BRAND_SOFT`, `INK`, `MUTED`, `LINE`) pelos valores acima e
  separar uma constante `RULE` (lima) e `ZEBRA`. O cabeçalho deixa de ter `backgroundColor`.
- **Fonte (decidido: Outfit):** registrar com `Font.register` e arquivos **TTF estáticos** (o react-pdf não lê `woff2`, e
  fonte variável dá problema), nos pesos 400 (Regular), 600 (SemiBold) e 700 (Bold), em `public/fonts/outfit/`. Carregam só na
  exportação, junto do `import('@react-pdf/renderer')` que já é dinâmico. Troca de `fontFamily: 'Helvetica'` e
  `'Helvetica-Bold'` por `'Outfit'` com `fontWeight` 400, 600 e 700. Outfit é SIL OFL 1.1: incluir o arquivo de licença
  na mesma pasta. Conferir os acentos e o "–" (U+2013) do horário no PDF gerado, e que `formatHoursLong` continua
  alinhado à direita (numerais não tabulares no Outfit; se a coluna de valor desalinhar, usar `fontFamily` próprio de
  números).
- O CSV de horas extras (`export-csv-button`) não tem visual e não muda.

## Celular, tablet e menus (D12 a D15)

| #   | Decisão                                                                                                                                                                                                                                                                                                   | Quadro                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| D12 | **Listas no celular são cards**, com título, subtítulo, valor e menu ⋯ (editar e excluir numa folha inferior) em vez de dois ícones soltos. Valem para Transações, Recorrentes, Horas extras, Categorias e Contas. No código só Transações tem `mobileCard`; as outras precisam implementar               | "… no celular"                           |
| D13 | **Tablet (768 a 996 px):** sidebar vira **trilho de ícones de 76 px** (mesmos 3 grupos separados por traço, avatar embaixo, nome em tooltip). Abaixo de 768 px, barra inferior. Hoje o app troca para o celular em 997 px, o que deixava tablet em pé com a navegação do celular (B6 em `06-findings.md`) | "Início no tablet"                       |
| D14 | **Menu do usuário** abre para cima do card do rodapé: Perfil, Modo claro/escuro e Sair (vermelho). O botão **Instalar app** fica no sidebar acima do card, só quando o navegador permite instalar                                                                                                         | "404, menu do usuário e seletor de data" |
| D15 | **404 de marca** (hoje é a página padrão do Next): logo, "404" neutro, "Página não encontrada", uma frase e "Ir para o início". Textos são proposta                                                                                                                                                       | idem                                     |

O seletor de data (`BaseDatePicker`) fica como está no código (ano, mês, setas, 6 semanas), só com as cores novas.

## Telas complementares (segunda passada)

Desenhadas depois do manual de estilo (`10-style-guide.md`), na seção "Telas complementares" do canvas.

| Quadro                | O que define                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Check-in: revisão     | Passo 3 de 3: resumo da importação (lidos, classificados, revisados, duplicados), resultado por conta, **Saldo Livre antes e depois** com a variação e a mudança de confiança, "Confirmar check-in" e "Voltar e revisar". Nada é salvo até confirmar.                                                                                                                                |
| Estados da interface  | Carregando (esqueleto que pulsa), vazio (convite com ação), erro de bloco (com "Tentar de novo"), sem saldo inicial (primeiro uso do Saldo Livre), offline (faixa) e toasts (sucesso, erro, informação).                                                                                                                                                                             |
| Configuração inicial  | **Assistente de 3 etapas** (corrigido: a primeira versão do quadro tinha uma tela só, sem ler o código): 1 Renda e ciclo de pagamento (período financeiro, orientação sobre o salário, "Continuar"), 2 Primeiras contas recorrentes (opcional: "Configurar depois" ou "Pular"), 3 Seu primeiro Saldo Livre ("Ir para o dashboard"). Sem botão de fechar e sem fechar ao clicar fora. |
| Notificações          | Popover de 420 px sob o sino: não lida com fundo de destaque, título 600 e ponto lima; lida sem ponto. Tipos: fatura a vencer e lembrete de check-in.                                                                                                                                                                                                                                |
| Menu Mais (celular)   | Folha inferior sobre a barra: Gastos, Recorrentes, Contas e cartões, Categorias, Perfil, Aparência (Claro/Escuro/Auto), Instalar app, Sair.                                                                                                                                                                                                                                          |
| Transações no celular | Lista agrupada por dia com total do dia, filtros em linha, FAB e **paginação mobile** (abaixo).                                                                                                                                                                                                                                                                                      |
| Entrar: Criar conta   | Tweak `tab` no quadro Entrar: campo Nome, dica de senha e "Cadastrar com Google".                                                                                                                                                                                                                                                                                                    |

### Paginação no celular (fecha uma pendência de D7)

Barra fixa de 72 px **acima** da barra inferior (que tem 68 px), com ‹ à esquerda, "1–10 de 124" e "Página 1 de 13" no centro,
o seletor "10 por página" e › em lima à direita. O seletor abre um menu com 10, 25, 50 e 100. O FAB sobe para ficar
acima da barra. O conteúdo ganha `padding-bottom` de 190 px.

## Propostas novas desta passada

| Item                                                             | Onde                  | Observação                                                                          |
| ---------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------- |
| Resumo da importação (39 automáticos, 3 revisados, 4 duplicados) | Check-in: revisão     | Depende de o back devolver contagens por categoria de resultado; confirmar contrato |
| Variação do Saldo Livre e "Confiança Baixa → Média"              | Check-in: revisão     | O app já mostra antes e depois; variação e confiança são novos                      |
| Total do dia no cabeçalho de cada grupo                          | Transações no celular | Derivável dos lançamentos                                                           |
| "Desfazer" no toast de criação                                   | Estados               | Exige endpoint ou janela de reversão; não existe                                    |
| Botão "Tentar de novo" no erro de bloco                          | Estados               | Refetch da consulta                                                                 |
| Opção "Auto" de tema                                             | Menu Mais             | `next-themes` já suporta "system"                                                   |

## Revisão visual do canvas (2026-12-09)

Os 23 quadros foram abertos renderizados, em escuro, e conferidos um a um. Corrigido na hora:

- Gastos: barra do período anterior quase invisível (agora `--muted-foreground` a 45%); rótulo "média" que cobria a barra
  (movido para o canto superior esquerdo do gráfico); barra "Livre × Faturas" usava azul e verde, fora da paleta (agora
  lima e laranja `--series-2`).
- Categorias: "1–10 de 16" com 8 linhas (agora 10 linhas; quadro de 880 px).
- Recorrentes: cabeçalho "Próxima execução" quebrava em duas linhas (coluna de 180 px).
- Notificações: popover maior que o quadro, com barras de rolagem (quadro de 800 px).
- Início: gráfico "Entradas e saídas por período" sem legenda (acrescentada).

**Ainda não conferido renderizado:** tema claro (só dark foi visto), Check-in original (só a revisão), Início e demais
telas no tablet.

## Cartões de vidro sobre brilho lima (D16)

Decisão de 2026-12-25, posterior ao canvas: **os cartões são de vidro sobre um brilho lima**. Vale para o cartão
compartilhado, os cartões de métrica, a tabela e os painéis soltos. Já está no código; medidas em `10-style-guide.md`
("Cartão de vidro").

- O tema escuro segue o mockup aprovado. No claro, o cartão é quase sólido e o brilho é discreto.
- O brilho fica no `body`, no canto superior esquerdo. Se um contraste falhar, baixa o brilho, não a cor do texto.
- Só o painel de fora desfoca e pinta fundo: duas camadas translúcidas reprovam o texto secundário em AA.
- O bloco de destaque (D8) continua sólido, sem vidro. Ganha borda translúcida (oliva no claro, lima no escuro),
  porque fundo e borda sumiam no brilho (cerca de 1,1:1).
- Dentro do vidro escuro, divisores e bordas de linha são brancos translúcidos: `--border` sólido quase sumia.

## Pendências do redesign

- Aplicar o logo "M" no app: `scripts/generate-pwa-icons.js`, `public/logo-moneyly.svg`, `Logo` (`components/elements/logo.tsx`),
  `manifest.json` e `layout.tsx` (ver `10-style-guide.md`, seção 5). `public/icons/income.png` e `expense.png` não mudam (verde e vermelho de dinheiro); **`badge.png` muda**, porque o script desenha o "$" (ver quadro "Notificações push").
- Ainda não desenhado: Início, Gastos, Contas, Horas extras, Recorrentes e Categorias no celular; Check-in no celular;
  seletores abertos em cada tela; modais de edição (conta, categoria, hora extra, recorrente, transferência).
- Tablet (768–997 px): ver B6 em `06-findings.md`.
- Aplicar no código: ordem em `08-target-palette.md` ("Aplicação").
