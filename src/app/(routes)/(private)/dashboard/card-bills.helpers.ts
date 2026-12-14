import type { CardBills } from '@/api/generated/types/CardBills';
import { FN_UTILS_DATE } from '@/lib/date';
import type { BillSegment, DashboardBill } from '@/types/routes-dashboard.type';
import {
  CARD_BILLS_HEADING,
  DUE_DATE_PATTERN,
  UNDETAILED_COLOR,
  UNDETAILED_LABEL,
} from './card-bills.constant';

const SERIES = ['--series-1', '--series-2', '--series-3', '--series-4', '--series-5'];
export const OTHER_COLOR = 'var(--series-other)';
export const OTHER_LABEL = 'Outras';

/**
 * Cor segue a categoria, não a posição no cartão: as 5 maiores no total de todos os cartões
 * ganham uma cor fixa (mesma cor em todos os cartões); o resto vira "Outras".
 */
export const buildCategoryColors = (bills: CardBills['bills']): Map<string, string> => {
  const totals = new Map<string, number>();
  for (const bill of bills) {
    for (const category of bill.categories) {
      let total = 0;
      const previous = totals.get(category.categoryId);
      if (previous != null) total = previous;
      totals.set(category.categoryId, total + category.amount);
    }
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, SERIES.length);
  return new Map(ranked.map(([categoryId], index) => [categoryId, `var(${SERIES[index]})`]));
};

export const billSegments = (
  bill: CardBills['bills'][number],
  colors: Map<string, string>
): BillSegment[] => {
  const segments: BillSegment[] = [];
  let other = 0;
  let detailed = 0;
  for (const category of bill.categories) {
    detailed += category.amount;
    const color = colors.get(category.categoryId);
    if (color) {
      segments.push({
        key: category.categoryId,
        name: category.name,
        amount: category.amount,
        color,
      });
    } else {
      other += category.amount;
    }
  }
  if (other > 0) {
    segments.push({ key: 'other', name: OTHER_LABEL, amount: other, color: OTHER_COLOR });
  }
  const undetailed = bill.total - detailed;
  if (undetailed > 0) {
    segments.push({
      key: 'undetailed',
      name: UNDETAILED_LABEL,
      amount: undetailed,
      color: UNDETAILED_COLOR,
    });
  }
  return segments;
};

// API antiga não manda `mode`: vale o texto de período, que é o que ela devolve.
export const billsHeading = (mode: CardBills['mode'] | undefined) => {
  if (mode === 'open') return CARD_BILLS_HEADING.open;
  return CARD_BILLS_HEADING.period;
};

export const describeDue = (bill: DashboardBill): string => {
  if (!bill.dueDate) return `vence dia ${bill.dueDay}`;
  return `vence ${FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, DUE_DATE_PATTERN)}`;
};
