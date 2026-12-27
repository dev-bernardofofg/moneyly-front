import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IAccountTotalsProps, ITotalEntry } from '@/types/routes-accounts.type';
import {
  CHECKING_TOTAL_LABEL,
  OWED_TOTAL_LABEL,
  PARTIAL_TOTAL_NOTE,
  SAVED_TOTAL_LABEL,
  TOTALS_LABEL,
} from './accounts.constant';
import { UNAVAILABLE_AMOUNT } from '../card-bills/card-bills.constant';

export const AccountTotals = ({ totals, hasCards, owed, owedLoading }: IAccountTotalsProps) => {
  const entries: ITotalEntry[] = [];
  if (totals.checking !== null) {
    const entry: ITotalEntry = { label: CHECKING_TOTAL_LABEL, amount: totals.checking };
    if (totals.isPartial) entry.note = PARTIAL_TOTAL_NOTE;
    entries.push(entry);
  }
  if (totals.saved !== null) entries.push({ label: SAVED_TOTAL_LABEL, amount: totals.saved });
  if (hasCards) {
    const entry: ITotalEntry = { label: OWED_TOTAL_LABEL, isLoading: owedLoading };
    if (owed !== undefined) entry.amount = owed;
    entries.push(entry);
  }
  if (entries.length === 0) return null;

  return (
    <section aria-label={TOTALS_LABEL}>
      <dl className="flex flex-wrap items-start gap-x-3 gap-y-2 px-1 tablet:gap-x-8 md:gap-x-10">
        {entries.map(({ label, amount, note, isLoading }) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                'whitespace-nowrap text-base font-bold tabular-nums tablet:text-lg md:text-xl',
                amount !== undefined && amount < 0 && 'text-expense-strong'
              )}
            >
              {isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : amount === undefined ? (
                UNAVAILABLE_AMOUNT
              ) : (
                FN_UTILS_NUMBERS.formatCurrency(amount)
              )}
            </dd>
            {note && (
              <dd className="w-0 min-w-full text-xs leading-tight tablet:w-auto tablet:max-w-44 text-muted-foreground">
                {note}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
};
