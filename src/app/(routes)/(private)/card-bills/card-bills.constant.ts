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
