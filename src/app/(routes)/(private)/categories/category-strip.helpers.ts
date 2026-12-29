import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import type {
  ICategorySegment,
  ICategorySegmentRow,
  ISegmentContent,
  IPeriodSegmentsInput,
  IUndetailed,
} from '@/types/routes-categories.type';
import type { IHistoryCategory } from '@/types/routes-insights.type';
import { CARD_UNPOSTED_CATEGORY_ID, UNDETAILED_NAME } from '../insights/insights.constant';
import { categoryIn, chosenItem } from '../insights/panel-comparison.helpers';
import {
  CATEGORY_SEGMENT_KIND,
  HIDDEN_LABEL,
  HIDDEN_SEGMENT_ID,
  SEGMENT_FILL_PCT,
  SEGMENT_ICON_PX,
  SEGMENT_SHARE_PX,
  SEGMENT_STRIPED_SHARE_PX,
  SEGMENT_STRIPED_WORDS_PX,
} from './category.constant';

export const segmentFill = (color: string): string =>
  `color-mix(in srgb, ${color} ${SEGMENT_FILL_PCT}%, transparent)`;

const total = (rows: Pick<IHistoryCategory, 'amount'>[]): number =>
  rows.reduce((sum, row) => sum + row.amount, 0);

const byAmount = (a: ICategorySegmentRow, b: ICategorySegmentRow): number =>
  b.amount - a.amount || a.name.localeCompare(b.name, 'pt-BR');

const spentRows = (insights: FinancialInsights): IHistoryCategory[] => {
  const item = chosenItem(insights);
  if (!item) return [];
  return item.categories.filter((row) => row.amount > 0);
};

// Do maior para o menor; depois as ocultas juntas e, por último, a fatura sem as compras.
export const periodSegments = ({
  insights,
  categories,
}: IPeriodSegmentsInput): ICategorySegment[] => {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const listed: ICategorySegmentRow[] = [];
  const hidden: IHistoryCategory[] = [];
  const undetailed: ICategorySegmentRow[] = [];

  for (const row of spentRows(insights)) {
    const { categoryId, amount } = row;
    const name = names.get(categoryId);
    if (categoryId === CARD_UNPOSTED_CATEGORY_ID) {
      const kind = CATEGORY_SEGMENT_KIND.undetailed;
      undetailed.push({ id: UNDETAILED_ID, name: UNDETAILED_NAME, amount, kind });
    } else if (name === undefined) {
      hidden.push(row);
    } else {
      listed.push({ id: categoryId, name, amount, kind: CATEGORY_SEGMENT_KIND.category });
    }
  }

  const rows = listed.sort(byAmount);
  if (hidden.length > 0) {
    const kind = CATEGORY_SEGMENT_KIND.hidden;
    rows.push({ id: HIDDEN_SEGMENT_ID, name: HIDDEN_LABEL, amount: total(hidden), kind });
  }
  rows.push(...undetailed);

  const sum = total(rows);
  // Gasto pequeno nunca se lê como 0%.
  return rows.map((row) => ({
    ...row,
    sharePct: Math.max(1, Math.round((row.amount / sum) * 100)),
  }));
};

export const undetailedOf = (insights: FinancialInsights): IUndetailed | null => {
  const item = chosenItem(insights);
  const bill = categoryIn(item, CARD_UNPOSTED_CATEGORY_ID);
  if (!item || !bill || bill.amount <= 0) return null;

  const { amount } = bill;
  const others = item.categories.filter((row) => row.categoryId !== CARD_UNPOSTED_CATEGORY_ID);
  const installments = others.reduce((sum, row) => sum + row.unposted, 0);
  if (installments <= 0) return { amount, missingPct: 100, postedPct: 0 };

  // Com parcela, nenhum dos dois lados pode aparecer como 0%.
  const share = Math.round((installments / (amount + installments)) * 100);
  const postedPct = Math.min(99, Math.max(1, share));
  return { amount, missingPct: 100 - postedPct, postedPct };
};

// O que cabe no segmento, pela largura medida.
export const segmentContent = (
  { kind, sharePct }: ICategorySegment,
  width: number
): ISegmentContent => {
  const share = `${sharePct}%`;
  if (kind === CATEGORY_SEGMENT_KIND.undetailed) {
    let text = '';
    if (width >= SEGMENT_STRIPED_SHARE_PX) text = share;
    if (width >= SEGMENT_STRIPED_WORDS_PX) text = `${share} ${UNDETAILED_NAME.toLowerCase()}`;
    return { hasIcon: false, text };
  }
  let text = '';
  if (width >= SEGMENT_SHARE_PX) text = share;
  return { hasIcon: width >= SEGMENT_ICON_PX, text };
};

// A barra inteira numa frase, para quem não a vê.
export const segmentsSentence = (segments: ICategorySegment[]): string =>
  segments
    .map(({ kind, name, sharePct }) => {
      let spoken = name;
      if (kind === CATEGORY_SEGMENT_KIND.undetailed) spoken = name.toLowerCase();
      return `${spoken} ${sharePct}%`;
    })
    .join(', ');
