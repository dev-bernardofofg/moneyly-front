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

export const NO_VALUES_LABEL = 'Valores indisponíveis';
export const NOTHING_COMPARED_LABEL = 'sem período para comparar';
export const COMPARED_PREFIX = 'vs. média de';
export const OPEN_PERIOD_LABEL = 'parcial até hoje';

export const CATEGORY_PANEL_QUERY = '(min-width: 1200px)';

// A tela e o esqueleto usam as mesmas medidas.
export const CATEGORY_LAYOUT_CLASS =
  'grid gap-3 min-[1200px]:grid-cols-[minmax(0,1fr)_296px] tablet:grid-rows-[minmax(0,1fr)]';
export const CATEGORY_GRID_CLASS =
  'grid auto-rows-[minmax(104px,150px)] grid-cols-3 content-start gap-2.5 max-tablet:auto-rows-[116px] tablet:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]';
export const CATEGORY_PANEL_CLASS =
  'glass hidden h-full max-h-[720px] flex-col self-start overflow-y-auto rounded-2xl border p-4 min-[1200px]:flex';
// Valor comprido diminui a letra para caber na mesma linha da pílula.
export const LONG_VALUE_LENGTH = 10;
export const HUGE_VALUE_LENGTH = 12;

// No celular o selo desce para a linha do nome: ao lado do ícone, a pílula do canto o cobre.
export const CATEGORY_TAG_CLASS =
  'shrink-0 px-[3px] py-0 text-[10px] max-tablet:absolute max-tablet:top-[38px] max-tablet:right-1.5 max-tablet:px-[5px]';
export const CATEGORY_PILL_CLASS =
  'ml-auto shrink-0 max-tablet:absolute max-tablet:top-2 max-tablet:right-1.5 [&_[data-slot=badge]]:gap-[2px] [&_[data-slot=badge]]:px-[5px] [&_[data-slot=badge]]:text-[11.5px] max-tablet:[&_[data-slot=badge]]:py-0 max-tablet:[&_[data-slot=badge]]:text-[10.5px]';
export const CATEGORY_PERIOD_CELL_CLASS = 'col-span-full tablet:col-span-2';

// 17 categorias e a célula de "Ocultas".
export const CATEGORY_SKELETON_IDS = Array.from(
  { length: 18 },
  (_, position) => `tile-${position}`
);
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
export const NEVER_USED_LABEL = 'Nunca usada';
export const STILL_LABEL = 'Sem movimento';
export const STILL_AVERAGE_LABEL = 'média';
export const seeEntriesOfLabel = (name: string) => `Ver lançamentos de ${name}`;

export const GLOBAL_ORIGIN_LABEL = 'Do Moneyly, nome fixo';
export const OWN_ORIGIN_LABEL = 'Sua categoria';
export const AVERAGE_PREFIX = 'Sua média:';
export const AVERAGE_LINE_LABEL = 'linha tracejada';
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
// Os ícones que cabem lado a lado no bloco.
export const HIDDEN_ICONS_LIMIT = 4;

export const LIST_ERROR_MESSAGE = 'Não foi possível carregar as categorias.';
export const GRID_LABEL = 'Categorias';
export const REMOVED_MESSAGE = 'Categoria removida';
export const hiddenMessage = (name: string) => `${name} ocultada. Está em Ocultas.`;
export const UNKNOWN_ACCOUNT_NAME = 'Conta';
// Do tablet para cima o corpo tem altura certa: sem ela as linhas da grade ficariam sempre em 150 px.
export const CATEGORY_BODY_CLASS =
  'grid min-h-0 grid-cols-[minmax(0,1fr)] content-start overflow-y-auto p-3 pb-28 tablet:grid-rows-[minmax(0,1fr)] md:px-5 md:pt-4 tablet:pb-4';
// Na folha as ações ficam presas embaixo: o mapa e a legenda não podem empurrá-las para fora.
export const CATEGORY_SHEET_CLASS =
  'max-h-[85dvh] scroll-pb-40 overflow-y-auto rounded-t-2xl px-4 pt-10 pb-0 [&_[data-category-actions]]:sticky [&_[data-category-actions]]:bottom-0 [&_[data-category-actions]]:bg-card [&_[data-category-actions]]:pt-2 [&_[data-category-actions]]:pb-6';
export const CATEGORY_SHEET_BODY_CLASS = 'mx-auto w-full max-w-md';

// Gráfico do cartão: os valores saem em 12 px, com respiro sobre a linha da média.
export const CHART_COLUMN_GAP_PX = 8;
export const CHART_CHAR_WIDTH_PX = 6.5;
export const CHART_LABEL_PADDING_PX = 8;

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
