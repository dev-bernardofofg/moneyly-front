import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICardUnpostedLineProps } from '@/types/routes-transactions.type';
import { CARD_UNPOSTED_LABEL } from './transaction.constant';

export const CardUnpostedLine = ({ amount }: ICardUnpostedLineProps) => (
  <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed glass px-4 py-3 md:px-5">
    <p className="min-w-0 text-sm text-muted-foreground">{CARD_UNPOSTED_LABEL}</p>
    <span className="shrink-0 text-[15px] font-semibold tabular-nums text-expense-strong">
      {FN_UTILS_NUMBERS.formatCurrency(amount)}
    </span>
  </div>
);
