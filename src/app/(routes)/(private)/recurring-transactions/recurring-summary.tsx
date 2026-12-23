import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { RecurringSummaryProps } from '@/types/routes-recurring-transactions.type';
import { monthlyEquivalent } from './recurring-transaction.utils';

export const RecurringSummary = ({
  recurringTransactions,
  loading,
  unavailable = false,
}: RecurringSummaryProps) => {
  let income = 0;
  let expense = 0;
  recurringTransactions.forEach((item) => {
    const monthly = monthlyEquivalent(item.amount, item.frequency);
    if (item.type === 'income') income += monthly;
    else expense += monthly;
  });

  return (
    <div className="grid grid-cols-2 gap-3">
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="text-[13px] font-medium text-muted-foreground">
          Entradas<span className="sm:hidden">/mês</span>
          <span className="hidden sm:inline"> previstas por mês</span>
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-32" />
        ) : (
          <p className="mt-1 truncate text-lg font-semibold tabular-nums text-income-strong sm:text-[28px]">
            {unavailable ? '—' : FN_UTILS_NUMBERS.formatCurrency(income)}
          </p>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="text-[13px] font-medium text-muted-foreground">
          Saídas<span className="sm:hidden">/mês</span>
          <span className="hidden sm:inline"> previstas por mês</span>
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-32" />
        ) : (
          <p className="mt-1 truncate text-lg font-semibold tabular-nums text-expense-strong sm:text-[28px]">
            {unavailable ? '—' : FN_UTILS_NUMBERS.formatCurrency(expense)}
          </p>
        )}
      </section>
    </div>
  );
};
