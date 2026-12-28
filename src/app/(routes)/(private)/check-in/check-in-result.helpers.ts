import { DELTA_AMOUNT_WORDS } from '@/components/cards/delta-pill.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IDeltaPill } from '@/types/components-cards.type';
import type { IFreeBalanceChange } from '@/types/routes-check-in.type';

export const describeBalanceChange = ({ before, after }: IFreeBalanceChange): IDeltaPill | null => {
  if (before === null || after === null || after.total === before) return null;

  const difference = after.total - before;
  let direction: IDeltaPill['direction'] = 'down';
  let tone: IDeltaPill['tone'] = 'bad';
  if (difference > 0) {
    direction = 'up';
    tone = 'good';
  }
  const amount = FN_UTILS_NUMBERS.formatCurrency(Math.abs(difference));

  return { direction, tone, text: `${amount} ${DELTA_AMOUNT_WORDS[direction]}` };
};
