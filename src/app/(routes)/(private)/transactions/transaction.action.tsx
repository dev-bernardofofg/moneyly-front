import { usePeriod } from '@/contexts/period-provider';
import { useGetTransactions } from '@/api/generated/hooks/transactions/transactions';
import { GetTransactionsQueryParamsTypeEnumKey } from '@/api/generated/types/GetTransactions';
import { usePagination } from '@/hooks/use-pagination';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

export const TRANSACTION_STATS_INTERATOR = [
  {
    name: 'Entradas',
    indicator: 'totalIncome',
    icon: TrendingUp,
    description: 'Entradas totais',
    isMonetary: true,
    variant: 'default',
    loading: false,
  },
  {
    name: 'Saídas',
    indicator: 'totalExpense',
    icon: TrendingDown,
    description: 'Gastos totais',
    isMonetary: true,
    variant: 'destructive',
    loading: false,
  },
] as const;

export const useTransactionsAction = () => {
  const { selectedPeriodId } = usePeriod();
  const { paginationParams, setPaginationParams } = usePagination();
  const [typeFilter, setTypeFilter] = useState<GetTransactionsQueryParamsTypeEnumKey | undefined>(
    undefined
  );
  const [accountFilter, setAccountFilter] = useState<string | undefined>(undefined);
  // Local à tela: o período global continua valendo para dashboard e gastos.
  const [allPeriods, setAllPeriods] = useState(false);

  let periodId: string | undefined;
  if (!allPeriods && selectedPeriodId != null) periodId = selectedPeriodId;

  const { data, isLoading, isFetching } = useGetTransactions(
    {
      page: paginationParams.page,
      limit: paginationParams.limit,
      periodId,
      type: typeFilter,
      accountId: accountFilter,
    },
    { query: { placeholderData: keepPreviousData } }
  );

  return {
    data,
    isLoading: isLoading || isFetching,
    paginationParams,
    setPaginationParams,
    typeFilter,
    setTypeFilter,
    accountFilter,
    setAccountFilter,
    allPeriods,
    setAllPeriods,
  };
};
