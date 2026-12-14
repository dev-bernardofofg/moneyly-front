import { type ChartConfig } from '@/components/evilcharts/ui/chart';

export const COLUMN_LABEL_PATTERN = 'MMM/yy';
export const FORECAST_MARK = '*';
export const FORECAST_NOTE = `${FORECAST_MARK} em aberto ou previsto`;

export const STATUS_LABEL = {
  closed: 'fechada',
  open: 'em aberto',
  projected: 'prevista',
} as const;

// Fatura fechada em tom cheio; aberta ou prevista num tom apagado da mesma cor, ainda com 3:1
// de contraste contra o fundo do card nos dois temas.
export const HISTORY_CHART_CONFIG = {
  installments: { label: 'Parcelado', colors: { light: ['#2a78d6'], dark: ['#3987e5'] } },
  other: { label: 'Demais compras', colors: { light: ['#eb6834'], dark: ['#d95926'] } },
  forecastInstallments: {
    label: 'Parcelado (em aberto ou previsto)',
    colors: { light: ['#5b97d8'], dark: ['#3f6fad'] },
  },
  forecastOther: {
    label: 'Demais (em aberto)',
    colors: { light: ['#c9805e'], dark: ['#a8502c'] },
  },
} satisfies ChartConfig;

export const Y_AXIS_WIDTH = 96;

export const CARD_SELECT_ID = 'card-bills-card';
export const NO_FORECAST_HINT =
  'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.';
