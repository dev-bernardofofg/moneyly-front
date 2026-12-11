import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { RecurringSummaryProps } from '@/types/routes-recurring-transactions.type';
import { monthlyEquivalent } from './recurring-transaction.utils';

export const RecurringSummary = ({ recurringTransactions, loading }: RecurringSummaryProps) => {
  let income = 0;
  let expense = 0;
  recurringTransactions.forEach((item) => {
    const monthly = monthlyEquivalent(item.amount, item.frequency);
    if (item.type === 'income') income += monthly;
    else expense += monthly;
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="rounded-2xl border border-border bg-card px-5 py-[18px]">
        <p className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
          Entradas previstas por mês
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-32" />
        ) : (
          <p className="mt-1.5 text-[28px] font-semibold tabular-nums text-income-strong">
            {FN_UTILS_NUMBERS.formatCurrency(income)}
          </p>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card px-5 py-[18px]">
        <p className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
          Saídas previstas por mês
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-32" />
        ) : (
          <p className="mt-1.5 text-[28px] font-semibold tabular-nums text-expense-strong">
            {FN_UTILS_NUMBERS.formatCurrency(expense)}
          </p>
        )}
      </section>
    </div>
  );
};
