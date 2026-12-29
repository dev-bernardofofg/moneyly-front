import type { ICategoryBars, ICategoryTile } from '@/types/routes-categories.type';
import {
  CHART_CHAR_WIDTH_PX,
  CHART_COLUMN_GAP_PX,
  CHART_DENSE_COLUMNS,
  CHART_DENSE_GAP_PX,
  CHART_THIN_CHARS,
  CHART_THIN_CHAR_WIDTH_PX,
  CHART_WIDE_CHARS,
  CHART_WIDE_CHAR_WIDTH_PX,
  CHART_LABEL_PADDING_PX,
  MIN_BAR_PCT,
  SHORT_MONTH_LENGTH,
  ZERO_BAR_PCT,
} from './category.constant';

export const chartGap = (columns: number): number => {
  if (columns >= CHART_DENSE_COLUMNS) return CHART_DENSE_GAP_PX;
  return CHART_COLUMN_GAP_PX;
};

const charWidth = (char: string): number => {
  if (CHART_THIN_CHARS.includes(char)) return CHART_THIN_CHAR_WIDTH_PX;
  if (CHART_WIDE_CHARS.includes(char)) return CHART_WIDE_CHAR_WIDTH_PX;
  return CHART_CHAR_WIDTH_PX;
};

const labelWidth = (label: string): number =>
  [...label].reduce((sum, char) => sum + charWidth(char), CHART_LABEL_PADDING_PX);

// Ou todos os valores cabem nas colunas, ou nenhum aparece.
export const labelsFit = (labels: string[], width: number): boolean => {
  const column = (width - chartGap(labels.length) * (labels.length - 1)) / labels.length;
  return labels.every((label) => labelWidth(label) <= column);
};

export const shortMonth = (month: string): string =>
  `${month.charAt(0).toUpperCase()}${month.slice(1, SHORT_MONTH_LENGTH)}`;

export const categoryBars = ({ columns, average }: ICategoryTile): ICategoryBars => {
  const amounts = columns.map((column) => column.amount || 0);
  let scale = Math.max(0, ...amounts);
  if (average !== null) scale = Math.max(scale, average);

  const heights = amounts.map((amount) => {
    if (amount <= 0) return ZERO_BAR_PCT;
    return Math.max((amount / scale) * 100, MIN_BAR_PCT);
  });
  let averageLine: number | null = null;
  if (average !== null) averageLine = (average / scale) * 100;
  return { heights, averageLine };
};
