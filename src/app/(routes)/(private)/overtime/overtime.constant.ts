export const HISTORY_MONTHS = 8;
export const MINUTES_PER_HOUR = 60;
export const AVERAGE_ROUNDING_MINUTES = 15;
// Teto, em minutos, dos degraus 1 e 2 do calendário; acima do último é o degrau 3.
export const HEAT_LIMIT_MINUTES = [150, 300] as const;
// Unificar com o WEEKDAY_LABELS do calendário do Início quando o branch de recorrentes entrar.
export const OVERTIME_WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const;
export const REMOVED_SUFFIX = '(removida)';

export const MONTH_NAME_PATTERN = 'MMMM';
export const MONTH_SHORT_PATTERN = 'MMM';
export const ISO_WEEKDAY_PATTERN = 'i';
export const MONTH_TITLE_PATTERN = "MMMM 'de' yyyy";
export const DAY_NAME_PATTERN = "d 'de' MMMM";
export const DAY_TITLE_PATTERN = "d 'de' MMM";
export const SHORT_DATE_PATTERN = 'dd/MM';
export const TIME_PATTERN = 'HH:mm';
// Altura da coluna, em % do espaço: a maior deixa lugar para o valor e a menor continua visível.
export const COLUMN_HEIGHT_PERCENT = { min: 4, max: 82 } as const;
export const NO_SHIFT_MARK = '–';
export const BEST_MONTH_CAPTION = 'Seu maior mês até agora';
// Abaixo do recorde o arredondamento não pode anunciar 0% nem 100%.
export const CAPTION_PERCENT_RANGE = { min: 1, max: 99 } as const;

export const OVERTIME_PAGE_LIMIT = 100;
// Sufixo da chave: o prefixo continua sendo o das horas extras, então a invalidação alcança.
export const OVERTIME_HISTORY_KEY = 'all';
export const CSV_MIME_TYPE = 'text/csv;charset=utf-8;';
export const CSV_BOM = '\uFEFF';

// Posições das séries somadas dia a dia.
export const LONGEST_MONTH = 31;
export const WEEKDAY_FULL_PATTERN = 'EEEE';
export const SHIFT_ROUNDING_MINUTES = 5;

export const CHART_LABEL =
  'Gráfico de horas por dia. Use as setas para escolher o dia e Enter para abrir.';
// Passos das linhas de fundo, em horas.
export const CHART_STEP_HOURS = [5, 10, 20, 25, 30, 50] as const;
export const CHART_MAX_STEPS = 4;
export const CHART_MIN_TOP_MINUTES = 600;
// Um dia curto não pode encher a faixa das barras.
export const BAR_MIN_SCALE_MINUTES = 480;
// Em px: margens do desenho, espaços entre linhas, barras e números dos dias.
export const CHART_PADDING = { left: 30, right: 44, top: 8, bottom: 16, between: 14 } as const;
export const CHART_BAR = {
  share: 0.27,
  minWidth: 3,
  maxWidth: 14,
  minHeight: 3,
  gap: 2,
  // Abaixo disto a barra reprova os 3:1 no card claro.
  opacity: 0.7,
} as const;
export const CHART_TOOLTIP = { width: 192, offset: 12 } as const;
// Abaixo desta largura por dia os números se atropelam: de 7 em 7, de 4 em 4 ou dia sim, dia não.
export const CHART_LABEL_SLOTS = { narrow: 14, medium: 22 } as const;
export const CHART_LABEL_EVERY = { narrow: 7, medium: 4, wide: 2 } as const;
// A esta distância da borda direita o total vai ao lado do ponto, e não em cima.
export const CHART_END_LABEL_ROOM = 60;
// Deslocamentos do total em relação ao ponto: em cima, ou ao lado perto da borda.
export const CHART_END_LABEL = { lift: 12, shift: 8, drop: 5 } as const;
export const LINE_DASH = { previous: '6 5', average: '0.1 6', guide: '2 3' } as const;
export const CHART_AREA_OPACITY = 0.34;
export const CHART_POINT_RADIUS = 5;

export const FULL_DATE_PATTERN = 'dd/MM/yyyy';
// O BaseTable não sabe de dia escolhido: a célula leva a marca e o contêiner pinta a linha e o cartão.
export const PICKED_ROWS_CLASS = [
  '[&_tr:has([data-picked])]:bg-highlight',
  '[&_li:has([data-picked])]:bg-highlight',
  '[&_li:has([data-picked])]:border-primary-strong',
  '[&_tr:has([data-picked])>td:first-child]:shadow-[inset_3px_0_0_hsl(var(--primary-strong))]',
].join(' ');
export const HISTORY_ERROR_MESSAGE = 'Não foi possível carregar as horas extras.';
export const TOTAL_LABEL = 'Total do mês';
// As mesmas medidas da tela carregada, para nada pular quando o histórico chega.
export const SKELETON_PANELS = [
  {
    id: 'top',
    className:
      'grid auto-rows-[300px] gap-3 md:h-[386px] md:auto-rows-auto md:grid-cols-[304px_minmax(0,1fr)]',
    panels: ['gauge', 'rhythm'],
  },
  {
    id: 'bottom',
    className:
      'grid auto-rows-[262px] gap-3 tablet:grid-cols-2 tablet:[&>:first-child]:col-span-2 xl:grid-cols-[1.35fr_1fr_0.95fr] xl:[&>:first-child]:col-span-1',
    panels: ['months', 'calendar', 'day'],
  },
] as const;
export const VIEW_TAB_CLASS =
  'h-[38px] flex-1 gap-2 rounded-[9px] px-4 data-[state=active]:bg-muted data-[state=active]:font-semibold data-[state=active]:shadow-none tablet:h-8 tablet:flex-none';
