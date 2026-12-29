import type { DashboardStats } from '@/api/generated/types/DashboardStats';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  IBlockBox,
  IBlockPaint,
  IBlockPaintInput,
  IBlockRect,
  IBlockStyle,
  ICategoryBlock,
  ISpentSummary,
  IRankedCategory,
} from '@/types/components-cards.type';
import type { IElementSize } from '@/types/hooks.type';
import {
  AMOUNT_CHAR_WIDTH_PX,
  BELOW_ONE_PERCENT_LABEL,
  CATEGORY_BLOCKS_BOX,
  CATEGORY_BLOCK_COLOR_PCTS,
  CATEGORY_BLOCK_COLOR_TEXT,
  CATEGORY_BLOCK_TONES,
  LABEL_HEIGHT_PX,
  LABEL_PADDING_PX,
  MIN_LABELLED_HEIGHT,
  MIN_LABELLED_WIDTH,
  SMALLEST_BOX_SIZE,
} from './category-blocks.constant';

const sumAmounts = (rows: IRankedCategory[]) => rows.reduce((total, row) => total + row.amount, 0);

// Posição do corte que deixa os dois grupos com a soma mais parecida.
const balancedCut = (rows: IRankedCategory[]) => {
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

const splitBox = (rows: IRankedCategory[], box: IBlockBox, aspect: number): IBlockRect[] => {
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

export const layoutBlocks = (rows: IRankedCategory[], aspect: number): IBlockRect[] => {
  if (rows.length === 0) return [];
  return splitBox(rows, CATEGORY_BLOCKS_BOX, aspect);
};

const fitsText = (rect: IBlockRect, amount: string, size: IElementSize) => {
  const width = (rect.width / CATEGORY_BLOCKS_BOX.width) * size.width;
  const height = (rect.height / CATEGORY_BLOCKS_BOX.height) * size.height;
  const textWidth = amount.length * AMOUNT_CHAR_WIDTH_PX + LABEL_PADDING_PX;
  return height >= LABEL_HEIGHT_PX && width >= textWidth;
};

const formatShare = (amount: number, total: number) => {
  const share = Math.round((amount / total) * 100);
  if (share === 0) return BELOW_ONE_PERCENT_LABEL;
  return `${share}%`;
};

const paintOf = ({ rank, color }: IBlockPaintInput): IBlockPaint => {
  if (!color) return { tone: CATEGORY_BLOCK_TONES[rank]! };
  const last = CATEGORY_BLOCK_COLOR_PCTS.length - 1;
  const percent = CATEGORY_BLOCK_COLOR_PCTS[Math.min(rank, last)];
  const fill = `color-mix(in srgb, ${color} ${percent}%, hsl(var(--card)))`;
  return { tone: CATEGORY_BLOCK_COLOR_TEXT, fill };
};

export const buildCategoryBlocks = (
  rows: IRankedCategory[],
  size: IElementSize = SMALLEST_BOX_SIZE,
  { color, isFluid }: IBlockStyle = {}
): ICategoryBlock[] => {
  const total = sumAmounts(rows);
  const rects = layoutBlocks(rows, size.width / size.height);
  // O tom segue o valor, não a posição: "Outras" vem por último e pode ser a maior.
  const byAmount = [...rows].sort((a, b) => b.amount - a.amount);

  return rows.map((row, index) => {
    const rect = rects[index]!;
    const amount = FN_UTILS_NUMBERS.formatCurrency(row.amount);
    const paint = paintOf({ rank: byAmount.indexOf(row), color });
    // Na caixa alta, um percentual pequeno ainda são muitos px: vale só a medida.
    const hasRoom = isFluid || rect.labelled;
    return {
      ...rect,
      labelled: hasRoom && fitsText(rect, amount, size),
      name: row.name,
      amount,
      label: `${row.name}, ${amount}, ${formatShare(row.amount, total)}`,
      ...paint,
    };
  });
};

// Os blocos somam só as categorias acima de zero; o total do período já abate os estornos.
export const describeSpent = (rows: IRankedCategory[], stats?: DashboardStats): ISpentSummary => {
  const blocksTotal = sumAmounts(rows);
  let total = blocksTotal;
  if (stats) total = stats.totalExpense;

  let refund: string | null = null;
  if (blocksTotal > total) refund = FN_UTILS_NUMBERS.formatCurrency(blocksTotal - total);

  return { total: FN_UTILS_NUMBERS.formatCurrency(total), refund };
};
