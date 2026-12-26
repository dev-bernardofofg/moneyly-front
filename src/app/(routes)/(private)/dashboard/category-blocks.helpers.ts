import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  IBlockBox,
  IBlockRect,
  ICategoryBlock,
  RankedCategory,
} from '@/types/routes-dashboard.type';
import {
  AMOUNT_CHAR_WIDTH_PX,
  BELOW_ONE_PERCENT_LABEL,
  CATEGORY_BLOCKS_ASPECT,
  CATEGORY_BLOCKS_BOX,
  CATEGORY_BLOCK_TONES,
  LABEL_HEIGHT_PX,
  LABEL_PADDING_PX,
  MIN_LABELLED_HEIGHT,
  MIN_LABELLED_WIDTH,
  SMALLEST_BOX_HEIGHT_PX,
  SMALLEST_BOX_WIDTH_PX,
} from './category-blocks.constant';

const sumAmounts = (rows: RankedCategory[]) => rows.reduce((total, row) => total + row.amount, 0);

// Posição do corte que deixa os dois grupos com a soma mais parecida.
const balancedCut = (rows: RankedCategory[]) => {
  const half = sumAmounts(rows) / 2;
  let cut = 1;
  let gap = Infinity;
  for (let index = 1; index < rows.length; index += 1) {
    const distance = Math.abs(sumAmounts(rows.slice(0, index)) - half);
    if (distance < gap) {
      cut = index;
      gap = distance;
    }
  }
  return cut;
};

const splitBox = (rows: RankedCategory[], box: IBlockBox, aspect: number): IBlockRect[] => {
  if (rows.length === 1) {
    const labelled = box.width >= MIN_LABELLED_WIDTH && box.height >= MIN_LABELLED_HEIGHT;
    return [{ key: rows[0]!.key, ...box, labelled }];
  }

  const cut = balancedCut(rows);
  const head = rows.slice(0, cut);
  const tail = rows.slice(cut);
  const share = sumAmounts(head) / sumAmounts(rows);
  const first = { ...box };
  const second = { ...box };

  // Os percentuais têm réguas diferentes: a largura só é comparável à altura depois da proporção.
  if (box.width * aspect >= box.height) {
    first.width = box.width * share;
    second.x = box.x + first.width;
    second.width = box.width - first.width;
  } else {
    first.height = box.height * share;
    second.y = box.y + first.height;
    second.height = box.height - first.height;
  }

  return [...splitBox(head, first, aspect), ...splitBox(tail, second, aspect)];
};

export const layoutBlocks = (rows: RankedCategory[], aspect: number): IBlockRect[] => {
  if (rows.length === 0) return [];
  return splitBox(rows, CATEGORY_BLOCKS_BOX, aspect);
};

const fitsSmallestBox = (rect: IBlockRect, amount: string) => {
  const width = (rect.width / CATEGORY_BLOCKS_BOX.width) * SMALLEST_BOX_WIDTH_PX;
  const height = (rect.height / CATEGORY_BLOCKS_BOX.height) * SMALLEST_BOX_HEIGHT_PX;
  const textWidth = amount.length * AMOUNT_CHAR_WIDTH_PX + LABEL_PADDING_PX;
  return height >= LABEL_HEIGHT_PX && width >= textWidth;
};

const formatShare = (amount: number, total: number) => {
  const share = Math.round((amount / total) * 100);
  if (share === 0) return BELOW_ONE_PERCENT_LABEL;
  return `${share}%`;
};

export const buildCategoryBlocks = (rows: RankedCategory[]): ICategoryBlock[] => {
  const total = sumAmounts(rows);
  const rects = layoutBlocks(rows, CATEGORY_BLOCKS_ASPECT);
  // O tom segue o valor, não a posição: "Outras" vem por último e pode ser a maior.
  const byAmount = [...rows].sort((a, b) => b.amount - a.amount);

  return rows.map((row, index) => {
    const rect = rects[index]!;
    const amount = FN_UTILS_NUMBERS.formatCurrency(row.amount);
    return {
      ...rect,
      labelled: rect.labelled && fitsSmallestBox(rect, amount),
      name: row.name,
      amount,
      label: `${row.name}, ${amount}, ${formatShare(row.amount, total)}`,
      tone: CATEGORY_BLOCK_TONES[byAmount.indexOf(row)]!,
    };
  });
};

export const formatTotalSpent = (rows: RankedCategory[]) =>
  FN_UTILS_NUMBERS.formatCurrency(sumAmounts(rows));
