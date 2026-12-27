import type { FlowLevel, FlowTone, IFlowPick } from '@/types/routes-accounts.type';

export const EXPENSE_CATEGORIES_SHOWN = 7;
export const ACCOUNT_CATEGORIES_SHOWN = 5;
export const REST_LABEL = 'Demais';
export const UNKNOWN_CARD_LABEL = 'Cartão não identificado';

export const INCOME_LABEL = 'Entrou';
export const EXPENSES_LABEL = 'Gastos';
export const BILLS_LABEL = 'Faturas';
export const FROM_SAVINGS_PREFIX = 'Veio de';
export const TO_SAVINGS_PREFIX = 'Foi para';
export const REMOVED_SUFFIX = '(removida)';
export const UNKNOWN_ACCOUNT_LABEL = 'Conta removida';
export const PATH_SEPARATOR = ' → ';

export const INCOME_NODE_ID = 'income';
export const EXPENSES_NODE_ID = 'expenses';
export const BILLS_NODE_ID = 'bills';
export const ACCOUNT_NODE_PREFIX = 'account:';
export const SOURCE_NODE_PREFIX = 'from:';
export const TARGET_NODE_PREFIX = 'to:';
export const INCOME_CATEGORY_PREFIX = 'in:';
export const EXPENSE_CATEGORY_PREFIX = 'out:';
export const REST_NODE_ID = 'out:rest';
export const BILL_NODE_PREFIX = 'bill:';
export const UNKNOWN_CARD_KEY = 'unknown';
export const PARTIAL_BILL_KEY = 'paid';

export const BILL_NAME_SEPARATOR = ' · ';
export const BILL_MONTH_PATTERN = 'MMM';
export const DAY_MONTH_PATTERN = 'dd/MM';

// As palavras depois de um percentual.
export const SHARE_OF_INCOME = 'do que entrou';
export const SHARE_INTO_PREFIX = 'do que entrou em';
export const SHARE_OUT_PREFIX = 'do que saiu de';
export const SHARE_CATEGORY_PREFIX = 'de';
export const SHARE_EXPENSES_PREFIX = 'dos gastos de';
export const SHARE_BILLS_PREFIX = 'das faturas pagas por';
export const SHARE_OF_INCOME_COLUMN = 'das entradas';
export const SHARE_OF_EXPENSE_COLUMN = 'dos gastos';
export const SHARE_OF_BILL_COLUMN = 'das faturas';

export const PERCENT = 100;
export const MAX_PARTIAL_PERCENT = 99;
export const TINY_SHARE_LABEL = 'menos de 1%';

export const SOURCE_COLUMN = 0;
export const OWN_COLUMN = 1;
export const TARGET_COLUMN = 2;
export const LEFT_COLUMN = 0;
export const RIGHT_COLUMN = 1;

export const DEFAULT_NODE_RANK = 0;
export const REST_NODE_RANK = 1;
export const BILLS_NODE_RANK = 1;
export const EXPENSES_NODE_RANK = 2;

export const KEY_SEPARATOR = '|';
export const ALL_LEVEL: FlowLevel = { kind: 'all' };
export const NOTHING_PICKED: IFlowPick = { id: null, isListingTransfers: false };
// Chave do caminho no history.state de cada entrada.
export const TRAIL_STATE_KEY = 'moneyFlowTrail';
// Reserva para o history.go que não vai a lugar nenhum: quem solta a trava é o popstate.
export const BACK_LOCK_MS = 3000;

export const NODE_WIDTH = 13;
export const COMPACT_NODE_WIDTH = 10;
export const MIN_NODE_HEIGHT = 3;
export const MIN_LINK_THICKNESS = 2;
export const LINK_TOUCH_WIDTH = 14;
export const MIN_SLOT = 38;
export const TOUCH_MIN_SLOT = 44;
export const BASE_HEIGHT = 340;
// Ao lado do painel o gráfico pode ficar estreito mesmo num computador.
export const COMPACT_CHART_WIDTH = 480;
export const SCALE_SEARCH_STEPS = 40;

// Entre os espaços de uma coluna: em Tudo o nome fica sobre a barra e pede mais respiro.
export const ASIDE_NODE_GAP = 6;
export const ABOVE_NODE_GAP = 12;

export const LEFT_MARGIN = 128;
export const RIGHT_MARGIN = 150;
export const COMPACT_LEFT_MARGIN = 92;
export const COMPACT_RIGHT_MARGIN = 98;

export const LABEL_LINE_HEIGHT = 15;
export const LABEL_GAP = 5;
// Corrente comprida em tela estreita: coluna sim, coluna não desce o bastante para os nomes
// não dividirem a mesma linha.
export const CROWDED_PITCH = 80;
export const STAGGER_OFFSET = 36;
export const LABEL_OFFSET = 9;
export const LABEL_CLEARANCE = 2;
export const SIDE_LABEL_HALF_HEIGHT = 16;
export const SIDE_LABEL_LINES = 2;
export const MIN_TOUCH_WIDTH = 44;
export const BAR_TOUCH_PADDING = 4;
// Largura média de um caractere da Outfit em relação ao corpo: o SVG não corta texto sozinho.
export const CHARACTER_WIDTH_RATIO = 0.53;
export const MIN_LABEL_CHARACTERS = 2;
export const ELLIPSIS = '…';
export const OPEN_MARK = ' ›';

export const LABEL_SIZE = 12.5;
export const COMPACT_LABEL_SIZE = 11.5;
export const ACCOUNT_LABEL_SIZE = 14;
export const COMPACT_ACCOUNT_LABEL_SIZE = 12.5;

export const SHORT_CURRENCY_PREFIX = 'R$ ';
export const CENTS_IN_REAL = 100;
export const CHART_LABEL = 'Caminho do dinheiro';
export const OPEN_ACTION_LABEL = 'abrir';
export const LINK_NAME_SEPARATOR = ' para ';
export const REVEAL_SECONDS = 0.5;

export const FLOW_TONE_COLOR: Record<FlowTone, string> = {
  income: 'hsl(var(--income))',
  account: 'hsl(var(--primary-strong))',
  savings: 'hsl(var(--flow-savings))',
  expense: 'hsl(var(--expense))',
  bill: 'hsl(var(--flow-bill))',
};
