export const CATEGORY_TILE_KIND = {
  expense: 'expense',
  income: 'income',
  unused: 'unused',
  unknown: 'unknown',
} as const;

// Altura mínima de uma coluna do gráfico pequeno, em %.
export const MIN_BAR_PCT = 8;
export const ZERO_BAR_PCT = 4;

export const OWN_SUFFIX = 'sua';
export const UNAVAILABLE_VALUE_WORDS = 'valor indisponível';
export const NEVER_USED_WORDS = 'nunca usada';
export const STILL_WORDS = 'sem movimento';
export const STILL_AVERAGE_WORDS = 'média de';
export const EXPENSE_WORDS = 'gasto de';
export const INCOME_WORDS = 'entrou';
export const ON_AVERAGE_WORDS = 'na média';
export const AVERAGE_DIRECTION_WORDS = { up: 'acima da média', down: 'abaixo da média' } as const;
export const SEE_DETAIL_WORDS = 'Ver detalhe';

export const CATEGORY_PANEL_QUERY = '(min-width: 1200px)';

// A tela e o esqueleto usam as mesmas medidas.
export const CATEGORY_LAYOUT_CLASS =
  'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 tablet:min-h-0 tablet:grid-rows-[minmax(0,1fr)] min-[1200px]:grid-cols-[minmax(0,1fr)_280px] min-[1440px]:grid-cols-[minmax(0,1fr)_320px]';
// A coluna rola sozinha quando não cabe; a folga de 4 px é do contorno de foco.
export const CATEGORY_COLUMN_CLASS =
  '@container flex min-w-0 flex-col gap-3.5 tablet:-m-1 tablet:min-h-0 tablet:overflow-y-auto tablet:p-1';
export const CATEGORY_PANEL_CLASS =
  'glass hidden h-full min-h-0 flex-col overflow-y-auto rounded-[18px] border p-[18px] min-[1200px]:flex';

// Colunas pela largura da coluna da esquerda; --rows acompanha para nenhuma linha passar de 420 px.
export const CARD_GRID_CLASS =
  'grid flex-auto grid-cols-2 gap-3.5 auto-rows-[minmax(232px,1fr)] max-[1439px]:auto-rows-[minmax(212px,1fr)] max-tablet:auto-rows-[minmax(196px,1fr)] max-tablet:gap-2.5 @min-[560px]:grid-cols-3 @min-[880px]:grid-cols-4 [--rows:var(--rows-2)] @min-[560px]:[--rows:var(--rows-3)] @min-[880px]:[--rows:var(--rows-4)] tablet:max-h-[calc(var(--rows)*420px+(var(--rows)-1)*14px)]';
export const MANY_CARDS_CLASS = '@min-[1150px]:grid-cols-5 @min-[1150px]:[--rows:var(--rows-5)]';
// Com mais cartões que isto, a coluna larga ganha a quinta coluna.
export const MANY_CARDS = 8;
export const CARD_CLASS =
  'glass relative flex min-w-0 flex-col rounded-[18px] border transition-[translate,border-color] hover:-translate-y-0.5 hover:border-(--category) motion-reduce:transition-none motion-reduce:hover:translate-y-0';
export const CHOSEN_CLASS = 'outline-2 -outline-offset-2 outline-primary-strong outline-solid';
export const COVER_BUTTON_CLASS =
  'absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid';
export const CARD_CHIP_CLASS = 'size-[42px] rounded-xl max-[1439px]:size-9';
export const SHELF_GRID_CLASS =
  'grid grid-cols-3 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(104px,1fr))]';

export const CARD_SKELETON_IDS = Array.from({ length: 8 }, (_, position) => `card-${position}`);
export const SHELF_SKELETON_IDS = Array.from({ length: 6 }, (_, position) => `shelf-${position}`);
export const CATEGORIES_LOADING_LABEL = 'Carregando categorias';
export const CATEGORY_DETAIL_LABEL = 'Detalhe da categoria';

// Tom apagado da cor da categoria, nas colunas que não são do período escolhido.
export const BAR_SOFT_PCT = 42;
export const SHORT_MONTH_LENGTH = 3;

export const UNAVAILABLE_AMOUNT = '—';
export const LOADING_VALUE_WORDS = 'carregando valor';
export const SPENT_LABEL = 'Saiu';
export const EARNED_LABEL = 'Entrou';
export const OWN_TAG = 'Sua';
export const STILL_AVERAGE_LABEL = 'média';
export const seeEntriesOfLabel = (name: string) => `Ver lançamentos de ${name}`;

export const GLOBAL_ORIGIN_LABEL = 'Do Moneyly, nome fixo';
export const OWN_ORIGIN_LABEL = 'Sua categoria';
export const AVERAGE_PREFIX = 'Sua média:';
export const STILL_IN_PERIOD_LABEL = 'Sem movimento neste período';
export const ALSO_EARNED_LABEL = 'Também entrou';
export const ALSO_SPENT_LABEL = 'Também saiu';
export const COLUMNS_GROUP_LABEL = 'nos últimos períodos';
export const columnName = (month: string, value: string) => `Ver ${month}: ${value}`;
export const NOTHING_YET_TITLE = 'Nada lançado ainda';
export const nothingYetText = (name: string) =>
  `O gráfico aparece no primeiro lançamento em ${name}.`;
export const VALUES_ERROR_TITLE = 'Valores não carregaram';
export const VALUES_ERROR_TEXT = 'Dá para ver, renomear e ocultar as categorias mesmo assim.';
export const RETRY_LABEL = 'Tentar de novo';
export const INCOME_ERROR_MESSAGE = 'Não foi possível carregar as entradas.';
export const EXPENSE_PLACES_TITLE = 'Onde foi';
export const INCOME_PLACES_TITLE = 'Em quais contas entrou';

export const SEE_ENTRIES_LABEL = 'Ver lançamentos';
export const HIDE_LABEL = 'Ocultar';
export const RENAME_LABEL = 'Renomear';
export const REMOVE_LABEL = 'Remover';
export const actionName = (action: string, name: string) => `${action} ${name}`;
export const HIDE_DESCRIPTION =
  'Ela sai das listas de escolha. Os lançamentos continuam com ela, e dá para mostrar de novo quando quiser.';
export const RENAME_DESCRIPTION = 'O nome muda em todas as telas.';
export const REMOVE_DESCRIPTION =
  'Só dá para remover uma categoria sem lançamentos. A remoção não tem volta.';

export const HIDDEN_LABEL = 'Ocultas';
export const HIDDEN_LOADING_LABEL = 'Ocultas, carregando';
export const NONE_HIDDEN_WORDS = 'nenhuma';
export const hiddenCountLabel = (count: number) => {
  if (count === 1) return '1 oculta';
  return `${count} ocultas`;
};
export const HIDDEN_SPENT_SUFFIX = 'neste período';
export const SHOW_AGAIN_LABEL = 'Mostrar de novo';
export const showAgainName = (name: string) => `Mostrar ${name} de novo`;
export const HIDDEN_DIALOG_TITLE = 'Categorias ocultas';
export const HIDDEN_DIALOG_DESCRIPTION =
  'Elas não aparecem para escolher. Lançamentos antigos continuam com elas.';
export const NOTHING_HIDDEN_DESCRIPTION =
  'Nada oculto. Ao ocultar uma categoria do Moneyly, ela vem para cá.';
export const HIDDEN_ERROR_MESSAGE = 'Não foi possível carregar as ocultas.';

export const LIST_ERROR_MESSAGE = 'Não foi possível carregar as categorias.';
export const GRID_LABEL = 'Categorias';
export const SUMMARY_LABEL = 'Resumo do período';
export const CARDS_LABEL = 'Com movimento neste período';
export const SHELF_TITLE = 'Sem movimento neste período';
export const SHELF_UNKNOWN_TITLE = 'Suas categorias';
export const NOTHING_SPENT_LABEL = 'Nada saiu neste período';
export const NOTHING_POSTED_TITLE = 'Nada lançado neste período';
export const UNPOSTED_BILL_WORDS = 'Fatura informada sem as compras';
export const MISSING_WORDS = 'sem compras';
export const POSTED_WORDS = 'já nos cards';
// Faixas da fatura: a altura mínima sempre comporta o texto inteiro.
export const SHARE_STRIP_CLASS =
  'flex min-h-[22px] items-end overflow-hidden rounded-[10px] px-3 py-1 [@container(min-height:88px)]:min-h-7';
export const SHARE_NUMBER_CLASS = 'text-sm leading-none [@container(min-height:88px)]:text-xl';
export const SEND_BILL_LABEL = 'Enviar a fatura';
export const UNDETAILED_HINT =
  'As compras desta fatura ainda não entraram. Envie a fatura e cada uma cai no card certo.';

// Larguras medidas do segmento a partir das quais cabe cada coisa.
export const SEGMENT_ICON_PX = 26;
export const SEGMENT_SHARE_PX = 64;
export const SEGMENT_STRIPED_SHARE_PX = 32;
export const SEGMENT_STRIPED_WORDS_PX = 150;
// Listras do que não foi detalhado: quanto do texto entra em cada faixa.
export const STRIPE_PCTS = [10, 3];
export const STRIPED_BACKGROUND = `repeating-linear-gradient(135deg, color-mix(in srgb, hsl(var(--foreground)) ${STRIPE_PCTS[0]}%, transparent) 0 7px, color-mix(in srgb, hsl(var(--foreground)) ${STRIPE_PCTS[1]}%, transparent) 7px 14px)`;
export const HIDDEN_SEGMENT_COLOR = 'hsl(var(--muted-foreground))';
export const REMOVED_MESSAGE = 'Categoria removida';
export const hiddenMessage = (name: string) => `${name} ocultada. Está em Ocultas.`;
export const UNKNOWN_ACCOUNT_NAME = 'Conta';
// Do tablet para cima o corpo tem altura certa: sem ela os cartões não teriam altura para encher.
export const CATEGORY_BODY_CLASS =
  'grid min-h-0 grid-cols-[minmax(0,1fr)] content-start gap-3 overflow-y-auto p-3 pb-28 tablet:grid-rows-[minmax(0,1fr)] md:px-5 md:pt-4 tablet:pb-4';
// Na folha as ações ficam presas embaixo: os blocos e a legenda não podem empurrá-las para fora.
export const CATEGORY_SHEET_CLASS =
  'max-h-[85dvh] scroll-pb-40 overflow-y-auto rounded-t-2xl px-4 pt-10 pb-0 [&_[data-category-actions]]:sticky [&_[data-category-actions]]:bottom-0 [&_[data-category-actions]]:bg-card [&_[data-category-actions]]:pt-2 [&_[data-category-actions]]:pb-6';
export const CATEGORY_SHEET_BODY_CLASS = 'mx-auto w-full max-w-md';

// Gráfico do cartão: os valores saem em 12 px, com respiro sobre a linha da média.
export const CHART_COLUMN_GAP_PX = 8;
// Com muitas colunas o vão encolhe, para os valores e os meses caberem.
export const CHART_DENSE_GAP_PX = 4;
export const CHART_DENSE_COLUMNS = 5;
// Separador e letra fina ocupam menos que um algarismo; o "m" ocupa mais.
export const CHART_CHAR_WIDTH_PX = 6.8;
export const CHART_THIN_CHAR_WIDTH_PX = 3.2;
export const CHART_WIDE_CHAR_WIDTH_PX = 10;
export const CHART_THIN_CHARS = ' ,.il';
export const CHART_WIDE_CHARS = 'm';
export const CHART_LABEL_PADDING_PX = 4;

export const CATEGORY_SEGMENT_KIND = {
  category: 'category',
  hidden: 'hidden',
  undetailed: 'undetailed',
} as const;
export const HIDDEN_SEGMENT_ID = 'hidden';
// Quanto da cor entra no fundo do segmento. Acima de 44 o verde de entrada reprova em AA no escuro.
export const SEGMENT_FILL_PCT = 42;
export const OTHER_PLACES_LABEL = 'Outros lugares';
// Chaves com prefixo ou próprias: um lugar pode se chamar como uma destas linhas.
export const PLACE_KEY_PREFIX = 'place:';
export const UNPOSTED_ROW_KEY = 'unposted-installments';
export const OTHER_PLACES_KEY = 'other-places';
