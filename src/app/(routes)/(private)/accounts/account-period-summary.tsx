'use client';

import { usePeriod } from '@/contexts/period-provider';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { useGetTransactions } from '@/api/generated/hooks/transactions/transactions';
import { Skeleton } from '@/components/ui/skeleton';
import type { AccountPeriodSummaryProps } from '@/types/routes-accounts.type';

// limit 1: só o summary interessa; a lista paginada já traz os totais do filtro inteiro.
export const AccountPeriodSummary = ({ accountId, isCard }: AccountPeriodSummaryProps) => {
  const { selectedPeriodId } = usePeriod();
  let periodId: string | undefined;
  if (selectedPeriodId != null) periodId = selectedPeriodId;
  const { data, isLoading } = useGetTransactions({
    page: 1,
    limit: 1,
    accountId,
    periodId,
  });
  const summary = data?.summary;
  let totalExpense = 0;
  if (summary?.totalExpense != null) totalExpense = summary.totalExpense;
  let totalIncome = 0;
  if (summary?.totalIncome != null) totalIncome = summary.totalIncome;

  if (isLoading) return <Skeleton className="h-10 w-full" />;

  if (isCard) {
    // No cartão o período da compra é o do fechamento: o total de despesas é a fatura que fecha nele.
    return (
      <div>
        <p className="text-[13px] text-muted-foreground">Fatura que fecha neste período</p>
        <p className="mt-1 font-semibold tabular-nums text-expense-strong">
          {FN_UTILS_NUMBERS.formatCurrency(totalExpense)}
        </p>
      </div>
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="min-w-0">
        <dt className="text-[13px] text-muted-foreground">Entradas no período</dt>
        <dd className="mt-1 font-semibold tabular-nums text-income-strong">
          {FN_UTILS_NUMBERS.formatCurrency(totalIncome)}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-[13px] text-muted-foreground">Saídas no período</dt>
        <dd className="mt-1 font-semibold tabular-nums text-expense-strong">
          {FN_UTILS_NUMBERS.formatCurrency(totalExpense)}
        </dd>
      </div>
    </dl>
  );
};
