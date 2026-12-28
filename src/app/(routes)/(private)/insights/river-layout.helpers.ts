import { largestScale } from '@/lib/chart';
import type {
  IRiverBlock,
  IRiverColumn,
  IRiverDrawnSeries,
  IRiverHeaderSlot,
  IRiverHeaderSlotInput,
  IRiverLayout,
  IRiverLayoutInput,
  IRiverRibbon,
} from '@/types/routes-insights.type';
import {
  BLOCK_GAP,
  CHART_HEIGHT,
  COLUMN_GAP_SHARE,
  COMPACT_CHART_HEIGHT,
  FULL_COLUMN_FILL,
  FULL_COLUMNS,
  HEADER_GAP,
  HEADER_HEIGHT,
  HEADER_OVERHANG,
  MAX_COLUMN_GAP,
  MAX_COLUMN_WIDTH,
  MAX_SELECTED_WIDTH,
  MIN_BLOCK_HEIGHT,
  MIN_COLUMN_GAP,
  MIN_SELECTED_WIDTH,
  SELECTED_COLUMN_SHARE,
} from './insights.constant';
import { blockText } from './river-labels.helpers';
import { drawnSeries, periodIndex } from './river.helpers';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

// Até três colunas, todas largas e iguais; com mais, só a escolhida.
const placeColumns = ({ river, width, selectedPeriodId }: IRiverLayoutInput) => {
  const { periods } = river;
  const count = periods.length;
  const full = count <= FULL_COLUMNS;
  const selected = periodIndex(river, selectedPeriodId);
  let columnWidth = Math.min(MAX_COLUMN_WIDTH, (width * FULL_COLUMN_FILL) / count);
  let wideWidth = columnWidth;
  let gap = 0;
  if (count > 1) gap = (width - columnWidth * count) / (count - 1);
  if (!full) {
    wideWidth = clamp(width * SELECTED_COLUMN_SHARE, MIN_SELECTED_WIDTH, MAX_SELECTED_WIDTH);
    gap = clamp(width * COLUMN_GAP_SHARE, MIN_COLUMN_GAP, MAX_COLUMN_GAP);
    columnWidth = (width - wideWidth - gap * (count - 1)) / (count - 1);
  }

  let x = 0;
  if (count === 1) x = (width - columnWidth) / 2;
  return periods.map((period, index) => {
    const wide = full || index === selected;
    let own = columnWidth;
    if (wide) own = wideWidth;
    const column = { periodId: period.id, x, width: own, wide };
    x += own + gap;
    return column;
  });
};

const scaleOf = (series: IRiverDrawnSeries[], count: number, room: number): number => {
  const stacks = Array.from({ length: count }, (_, index) =>
    series.map((item) => item.amounts[index]).filter((amount) => amount > 0)
  );
  const heightOf = (amounts: number[], scale: number) =>
    amounts.reduce(
      (total, amount) => total + Math.max(MIN_BLOCK_HEIGHT, amount * scale),
      Math.max(amounts.length - 1, 0) * BLOCK_GAP
    );
  const sums = stacks.map((amounts) => amounts.reduce((total, amount) => total + amount, 0));
  const tallest = Math.max(...sums, 0);
  if (tallest === 0) return 0;
  return largestScale({
    ceiling: room / tallest,
    fits: (scale) => stacks.every((amounts) => heightOf(amounts, scale) <= room),
  });
};

const ribbonPath = (from: IRiverBlock, to: IRiverBlock): string => {
  const x0 = from.x + from.width;
  const x1 = to.x;
  const middle = (x0 + x1) / 2;
  const top = `M${x0},${from.y}C${middle},${from.y} ${middle},${to.y} ${x1},${to.y}`;
  const back = `C${middle},${to.y + to.height} ${middle},${from.y + from.height}`;
  return `${top}V${to.y + to.height}${back} ${x0},${from.y + from.height}Z`;
};

// Só entre colunas vizinhas e só para categoria: tracejado não tem caminho.
const placeRibbons = (
  blocks: IRiverBlock[],
  series: IRiverDrawnSeries[],
  columns: Omit<IRiverColumn, 'top'>[]
): IRiverRibbon[] =>
  series
    .filter((item) => !item.dashed)
    .flatMap((item) =>
      columns.slice(1).flatMap((column, index) => {
        const fromPeriodId = columns[index].periodId;
        const own = blocks.filter((block) => block.seriesId === item.id);
        const from = own.find((block) => block.periodId === fromPeriodId);
        const to = own.find((block) => block.periodId === column.periodId);
        if (!from || !to) return [];
        const path = ribbonPath(from, to);
        return [{ seriesId: item.id, fromPeriodId, toPeriodId: column.periodId, path }];
      })
    );

export const layoutRiver = (input: IRiverLayoutInput): IRiverLayout => {
  const { river, compact } = input;
  let height = CHART_HEIGHT;
  if (compact) height = COMPACT_CHART_HEIGHT;
  const series = drawnSeries(river);
  const placed = placeColumns(input);
  const scale = scaleOf(series, placed.length, height - HEADER_HEIGHT - HEADER_GAP);

  const blocks: IRiverBlock[] = [];
  const columns = placed.map((column, index) => {
    const { periodId, x, width, wide } = column;
    let bottom = height;
    let top = height;
    for (const item of series) {
      const amount = item.amounts[index];
      if (amount <= 0) continue;
      const own = Math.max(MIN_BLOCK_HEIGHT, amount * scale);
      top = bottom - own;
      let text = blockText({ name: item.name, amount, width, height: own, compact });
      if (!wide) text = { label: null, value: null };
      blocks.push({ seriesId: item.id, periodId, x, y: top, width, height: own, ...text });
      bottom = top - BLOCK_GAP;
    }
    return { ...column, top };
  });

  return { height, columns, blocks, ribbons: placeRibbons(blocks, series, placed) };
};

// Faixa do cabeçalho: passa pouco da coluna, sem cruzar o meio da folga, e fica no centro dela.
// Só sai do centro na borda do gráfico, quando o texto não caberia.
export const headerSlot = (input: IRiverHeaderSlotInput): IRiverHeaderSlot => {
  const { columns, index, width, need } = input;
  const column = columns[index];
  const previous = columns[index - 1];
  const next = columns[index + 1];
  let start = 0;
  if (previous) start = (previous.x + previous.width + column.x) / 2;
  let end = width;
  if (next) end = (column.x + column.width + next.x) / 2;

  const center = column.x + column.width / 2;
  const centered = 2 * Math.min(center - start, end - center);
  let own = Math.min(Math.max(column.width + 2 * HEADER_OVERHANG, need), end - start);
  if (need <= centered) own = Math.min(own, centered);
  return { x: clamp(center - own / 2, start, end - own), width: own };
};
