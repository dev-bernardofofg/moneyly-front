export const COLUMN_LABEL_PATTERN = 'MMM/yy';
export const CELL_SEPARATOR = ' · ';

// "atual" é a fatura que ainda recebe compras; "aberta", no dashboard, é a que falta pagar.
export const STATUS_LABEL = {
  closed: 'pendente',
  open: 'atual',
  projected: 'prevista',
} as const;

export const PAID_LABEL = 'paga';

export const PAID_BY_IMPORT_LABEL = 'paga (extrato)';

// A fatura devida, a que falta pagar.
export const OWED_LABEL = 'a pagar';

export const CLOSING_LABEL = {
  closed: 'fechada',
  tomorrow: 'fecha amanhã',
  inDays: (days: number) => `fecha em ${days} dias`,
} as const;

export const NO_FORECAST_HINT =
  'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.';

export const MONTH_LABEL_PATTERN = 'MMM';
export const JANUARY = '01';
// Variação menor que isso, em %, não é mostrada.
export const MIN_DELTA_PCT = 1;

// Os seis primeiros seguem as opacidades de CATEGORY_BLOCK_TONES; o último é o "Não detalhado".
export const BREAKDOWN_TONES = [
  'bg-primary-strong',
  'bg-primary-strong/55',
  'bg-primary-strong/32',
  'bg-primary-strong/24',
  'bg-primary-strong/18',
  'bg-primary-strong/12',
  'bg-muted-foreground/40',
];
export const OTHER_TONE = 5;
export const UNDETAILED_TONE = 6;
export const UNDETAILED_KEY = 'undetailed';

export const BILL_MONTH_PATTERN = "MMMM 'de' yyyy";
export const BILL_TITLE_PREFIX = 'Fatura de';
export const DUE_PREFIX = 'vence';
export const LIMIT_SUFFIX = 'do limite';
export const UNAVAILABLE_AMOUNT = '—';
export const UNAVAILABLE_LABEL = 'fatura indisponível';
export const LOADING_LABEL = 'carregando fatura';
export const INFORMED_NOTE = 'Valor informado por você. O detalhe vem ao importar a fatura.';
export const PROJECTED_NOTE = 'Só as parcelas já conhecidas.';

// Coluna estreita: acima de mil reais o valor vira "7,3 mil".
export const THOUSAND = 1000;
export const THOUSAND_SUFFIX = 'mil';
export const SHORT_AMOUNT_FORMATTER = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

// `prefers-reduced-motion` desliga pelo globals.css.
export const ENTER_CLASS = 'animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ease-out';

// A maior coluna não chega ao topo: sobra lugar para o valor.
export const TALLEST_COLUMN_PCT = 86;
export const PHASE_BAR_CLASS = {
  past: 'bg-primary-strong/40',
  owed: 'bg-primary-strong',
  forecast:
    'bg-[repeating-linear-gradient(135deg,hsl(var(--primary-strong)/0.34)_0_4px,hsl(var(--primary-strong)/0.1)_4px_8px)]',
} as const;

export const SITUATION_BADGE = { good: 'income', neutral: 'secondary' } as const;

export const TRACKS_TITLE = 'Parcelas em andamento';
export const NO_INSTALLMENTS_MESSAGE = 'Nenhuma compra parcelada neste cartão.';
export const NO_ONGOING_MESSAGE = 'Nenhuma compra parcelada em andamento.';
export const REMAINING_LABEL = 'faltam';
export const FINISHED_SUMMARY = (count: number) => {
  if (count === 1) return 'Ver 1 concluída';
  return `Ver ${count} concluídas`;
};
export const PER_MONTH_SUFFIX = 'por mês';
export const TRACK_ENDS_PREFIX = 'termina em';
export const TRACK_ENDED_PREFIX = 'terminou em';
export const TRACK_PAID_SUFFIX = 'pagas';
export const TRACK_UNPAID_LABEL = 'todas cobradas, falta pagar';
// Acima disso os traços ficam finos demais: barra contínua.
export const MAX_TRACK_SLOTS = 12;
export const TRACK_SLOT_CLASS = {
  done: 'bg-primary-strong/40',
  current: 'bg-primary-strong',
  left: 'bg-foreground/10',
} as const;

export const ACCOUNTS_ERROR_MESSAGE = 'Não foi possível carregar os cartões.';
export const BILLS_ERROR_MESSAGE = 'Não foi possível carregar as faturas dos cartões.';
export const HISTORY_ERROR_MESSAGE = 'Não foi possível carregar o histórico das faturas.';
