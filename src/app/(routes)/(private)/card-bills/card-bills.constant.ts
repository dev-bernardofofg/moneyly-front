import { type ChartConfig } from '@/components/evilcharts/ui/chart';

export const COLUMN_LABEL_PATTERN = 'MMM/yy';
export const FORECAST_MARK = '*';
export const FORECAST_NOTE = `${FORECAST_MARK} fatura atual ou prevista`;
export const CELL_SEPARATOR = ' · ';

// "atual" é a fatura que ainda recebe compras; "aberta", no dashboard, é a que falta pagar.
export const SITUATION_LABEL = {
  paid: 'paga',
  pending: 'pendente',
  current: 'atual',
  projected: 'prevista',
} as const;

// A fatura devida, a que falta pagar.
export const OWED_LABEL = 'a pagar';

export const CLOSING_LABEL = {
  closed: 'fechada',
  tomorrow: 'fecha amanhã',
  inDays: (days: number) => `fecha em ${days} dias`,
} as const;

// Fatura fechada em tom cheio; atual ou prevista num tom apagado da mesma cor, ainda com 3:1
// de contraste contra o fundo do card nos dois temas.
export const HISTORY_CHART_CONFIG = {
  installments: { label: 'Parcelado', colors: { light: ['#2a78d6'], dark: ['#3987e5'] } },
  other: { label: 'Demais compras', colors: { light: ['#eb6834'], dark: ['#d95926'] } },
  forecastInstallments: {
    label: 'Parcelado (atual ou previsto)',
    colors: { light: ['#5b97d8'], dark: ['#3f6fad'] },
  },
  forecastOther: {
    label: 'Demais (atual)',
    colors: { light: ['#c9805e'], dark: ['#a8502c'] },
  },
} satisfies ChartConfig;

export const Y_AXIS_WIDTH = 96;

export const CARD_SELECT_ID = 'card-bills-card';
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
export const INFORMED_NOTE = 'Valor informado por você. O detalhe vem ao importar a fatura.';
export const PROJECTED_NOTE = 'Só as parcelas já conhecidas.';

// Coluna estreita: acima de mil reais o valor vira "7,3 mil".
export const THOUSAND = 1000;
export const THOUSAND_SUFFIX = 'mil';
export const SHORT_AMOUNT_FORMATTER = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

// A maior coluna não chega ao topo: sobra lugar para o valor.
export const TALLEST_COLUMN_PCT = 86;
export const PHASE_BAR_CLASS = {
  past: 'bg-primary-strong/40',
  owed: 'bg-primary-strong',
  forecast:
    'bg-[repeating-linear-gradient(135deg,hsl(var(--primary-strong)/0.34)_0_4px,hsl(var(--primary-strong)/0.1)_4px_8px)]',
} as const;

export const SITUATION_BADGE = { good: 'income', neutral: 'secondary' } as const;
