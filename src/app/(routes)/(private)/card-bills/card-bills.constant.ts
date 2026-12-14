import { type ChartConfig } from '@/components/evilcharts/ui/chart';

export const COLUMN_LABEL_PATTERN = 'MMM/yy';
export const FORECAST_MARK = '*';
export const FORECAST_NOTE = `${FORECAST_MARK} em aberto ou previsto`;

export const STATUS_LABEL = {
  closed: 'fechada',
  open: 'em aberto',
  projected: 'prevista',
} as const;

// Fatura fechada em tom cheio; aberta ou prevista no tom claro da mesma cor.
export const HISTORY_CHART_CONFIG = {
  installments: { label: 'Parcelado', colors: { light: ['#2a78d6'], dark: ['#3987e5'] } },
  other: { label: 'Demais compras', colors: { light: ['#eb6834'], dark: ['#d95926'] } },
  forecastInstallments: {
    label: 'Parcelado (em aberto ou previsto)',
    colors: { light: ['#9cc3ee'], dark: ['#1f4d85'] },
  },
  forecastOther: {
    label: 'Demais (em aberto)',
    colors: { light: ['#f5b89e'], dark: ['#7a3216'] },
  },
} satisfies ChartConfig;

export const Y_AXIS_WIDTH = 96;

export const CARD_SELECT_ID = 'card-bills-card';
export const NO_FORECAST_HINT =
  'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.';
