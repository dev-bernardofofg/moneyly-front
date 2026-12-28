export const TOP_CATEGORIES = 6;
export const UPCOMING_ID = 'upcoming';

// Id com que o back manda a fatura informada sem as compras.
export const CARD_UNPOSTED_CATEGORY_ID = 'card-unposted';
export const SERIES_COLORS = [
  'var(--series-1)',
  'var(--series-2)',
  'var(--series-3)',
  'var(--series-4)',
  'var(--series-5)',
  'var(--series-6)',
];
export const OTHERS_NAME = 'Demais';
export const OTHERS_COLOR = 'hsl(var(--muted-foreground))';
export const PERIOD_NAME_PATTERN = 'MMMM';
export const DAY_MONTH_PATTERN = 'dd/MM';

export const UNDETAILED_NAME = 'Não detalhado';
export const UPCOMING_NAME = 'Previsto';
export const RIVER_LABEL = 'Gastos por categoria em cada período';

export const CHART_HEIGHT = 380;
export const COMPACT_CHART_HEIGHT = 340;
// Faixa acima de cada coluna, onde ficam o botão do período e até cinco linhas de texto.
export const HEADER_HEIGHT = 72;
export const HEADER_GAP = 2;
export const HEADER_CLEARANCE = 4;
// Quanto o botão do período passa de cada lado da coluna: mais que isso, ele cobre as faixas.
export const HEADER_OVERHANG = 10;
export const HEADER_SIZES = { name: 12, amount: 12.5, status: 11 };
export const NARROW_HEADER_SIZES = { name: 11, amount: 11, status: 10 };
// Os valores saem em negrito: mais largos que a média da fonte.
export const AMOUNT_WIDTH_RATIO = 0.6;
export const SHORT_NAME_LENGTH = 3;
export const REAIS_PER_THOUSAND = 1000;

export const BLOCK_GAP = 2;
export const MIN_BLOCK_HEIGHT = 3;
export const FULL_COLUMNS = 3;
export const FULL_COLUMN_FILL = 0.75;
export const MAX_COLUMN_WIDTH = 220;
export const SELECTED_COLUMN_SHARE = 0.28;
export const MIN_SELECTED_WIDTH = 90;
export const MAX_SELECTED_WIDTH = 180;
export const COLUMN_GAP_SHARE = 0.03;
export const MIN_COLUMN_GAP = 8;
export const MAX_COLUMN_GAP = 24;

export const LABEL_MIN_HEIGHT = 15;
export const VALUE_MIN_HEIGHT = 30;
export const BLOCK_TEXT_SIZE = 12;
export const COMPACT_BLOCK_TEXT_SIZE = 11;
export const BLOCK_TEXT_LEFT = 11;
export const COMPACT_BLOCK_TEXT_LEFT = 9;
export const BLOCK_TEXT_RIGHT = 6;
export const MIN_NAME_CHARACTERS = 3;
export const BLOCK_RADIUS = 6;
export const ACCENT_WIDTH = 4;
// Linhas de base do texto em relação ao meio do bloco.
export const ONE_LINE_OFFSET = 4;
export const FIRST_LINE_OFFSET = -2;
export const SECOND_LINE_OFFSET = 12;
export const SELECTED_FILL_OPACITY = 0.5;
export const FILL_OPACITY = 0.32;
export const DASHED_FILL_OPACITY = 0.18;
export const DASH_PATTERN = '4 4';
export const TABLE_LABEL = 'Gastos por período';
// Vence o respiro e a letra da tabela do Shadcn: no celular as quatro colunas não cabem com eles.
export const TABLE_CELL_CLASS = 'px-1 text-[11px] first:pl-0 last:pr-0 sm:px-2 sm:text-xs';

export const CHANGE_KIND = { average: 'average', samePoint: 'samePoint', none: 'none' } as const;
export const PANEL_VIEW = {
  summary: 'summary',
  category: 'category',
  others: 'others',
  undetailed: 'undetailed',
} as const;

// Abaixo disso a variação é "= normal": o mesmo limite do back.
export const STABLE_DELTA_PCT = 10;
export const MAX_CHANGES = 8;
export const MINI_BAR_MAX_HEIGHT = 46;
export const MINI_BAR_MIN_HEIGHT = 2;

export const PANEL_LABEL = 'Detalhes dos gastos';
export const CHANGES_TITLE = 'O que mais mudou';
export const DESTINATION_TITLE = 'Para onde foi';
export const NORMAL_NOTE = '= normal';
export const NEW_NOTE = 'novo';
export const OPEN_NOTE = 'em andamento';
export const INCOMPLETE_NOTE = 'período incompleto';
export const FIRST_PERIOD_NOTE = 'primeiro período completo';
export const LATE_NOTE_PREFIX = 'dados até';
export const CUT_NOTE_PREFIX = 'até';
export const VERSUS_PREFIX = 'vs.';
export const NORMAL_REFERENCE = 'normal';
export const REFUNDS_SUFFIX = 'em estornos';
export const NO_SPENDING_MESSAGE = 'Nenhum gasto neste período';
export const NOTHING_IN_PERIOD_MESSAGE = 'Nada neste período';
export const BACK_LABEL = 'Voltar';
export const SELECTED_WORD = 'selecionado';
export const COLUMNS_LABEL = 'Valor em cada período';
export const PLACES_TITLE = 'Onde gastou';
export const PLACES_LOADING_LABEL = 'Carregando os lugares';
export const PLACES_ERROR_MESSAGE = 'Não foi possível carregar os lugares.';
export const PLACE_COUNT_SUFFIX = 'x';
export const UNPOSTED_INSTALLMENTS_LABEL = 'Parcelas previstas';
export const BILLS_LOADING_LABEL = 'Carregando as faturas';
export const CHECK_IN_LABEL = 'Fazer check-in';

export const seeEntriesLabel = (count: number) => {
  if (count === 1) return 'Ver 1 lançamento';
  return `Ver ${count} lançamentos`;
};

export const PAGE_TITLE = 'Gastos';
export const MAX_COLUMNS = 6;
export const NARROW_COLUMNS = 3;
// Marca, no estado do histórico, a entrada que a própria tela empilhou.
export const PUSHED_STATE_KEY = 'insightsCategory';

export const TOTALS_TITLE = 'Números do período';
export const SPENT_LABEL = 'Gastou';
export const INCOME_LABEL = 'Entrou';
export const LEFT_LABEL = 'Sobrou';
export const MISSING_LABEL = 'Faltou';
export const FORECAST_LABEL = 'Previsto';
export const RIVER_TITLE = 'Categorias por período';
export const INSIGHTS_ERROR_MESSAGE = 'Não foi possível carregar os gastos.';
export const INSIGHTS_LOADING_LABEL = 'Carregando os gastos';

export const SUBSCRIPTIONS_TITLE = 'Possíveis assinaturas';
export const SUBSCRIPTIONS_DESCRIPTION =
  'Cobranças que se repetem e ainda não são recorrências. Cadastre para elas entrarem previstas no Saldo Livre.';
export const SUBSCRIPTIONS_ERROR_MESSAGE = 'Não foi possível carregar as possíveis assinaturas.';
export const CADENCE_LABELS = { weekly: 'Semanal', monthly: 'Mensal', yearly: 'Anual' } as const;

export const SHARE_SUFFIX = 'dos gastos';
export const AVERAGE_PREFIX = 'média de';
export const IN_PREFIX = 'em';
export const FACT_SEPARATOR = ' · ';

export const periodsLabel = (count: number) => {
  if (count === 1) return '1 período';
  return `${count} períodos`;
};

export const restLabel = (count: number) => `Outras ${count} categorias`;
