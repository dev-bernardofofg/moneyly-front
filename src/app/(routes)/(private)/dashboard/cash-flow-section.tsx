import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { CashFlowSectionProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';
import { describeComparison } from './cash-flow.helpers';

export const CashFlowSection = ({ stats, comparison, loading }: CashFlowSectionProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const versusAverage = describeComparison(comparison);

  return (
    <section
      aria-label="Entradas e saídas"
      className="grid size-full grid-cols-2 content-center gap-5 rounded-2xl border border-border bg-card p-5 lg:grid-cols-1 lg:p-6"
    >
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">Entradas</p>
        {loading ? (
          <Skeleton className="mt-1 h-7 w-28" />
        ) : (
          <p className="mt-1 truncate text-lg font-semibold tabular-nums sm:text-2xl">
            {stats ? money(stats.totalIncome) : '—'}
          </p>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">Saídas</p>
        {loading ? (
          <Skeleton className="mt-1 h-7 w-28" />
        ) : (
          <p className="mt-1 truncate text-lg font-semibold tabular-nums sm:text-2xl">
            {stats ? money(stats.totalExpense) : '—'}
          </p>
        )}
        {versusAverage && (
          <Link
            href={ROUTES.INSIGHTS}
            className={cn(
              'mt-1 inline-flex min-h-6 items-center text-sm underline-offset-2 hover:underline',
              versusAverage.isAbove ? 'text-expense-strong' : 'text-income-strong'
            )}
          >
            {versusAverage.text}
          </Link>
        )}
      </div>
    </section>
  );
};
