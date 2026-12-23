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
  const [typeFilter, setTypeFilterState] = useState<
    GetTransactionsQueryParamsTypeEnumKey | undefined
  >(undefined);
  const [accountFilter, setAccountFilterState] = useState<string | undefined>(undefined);
  // Local à tela: o período global continua valendo para dashboard e gastos.
  const [allPeriods, setAllPeriodsState] = useState(false);

  // Resultado menor que a página pedida volta vazio, então todo filtro recomeça na página 1.
  const setTypeFilter = (next: GetTransactionsQueryParamsTypeEnumKey | undefined) => {
    setTypeFilterState(next);
    setPaginationParams({ page: 1 });
  };
  const setAccountFilter = (next: string | undefined) => {
    setAccountFilterState(next);
    setPaginationParams({ page: 1 });
  };
  const setAllPeriods = (next: boolean) => {
    setAllPeriodsState(next);
    setPaginationParams({ page: 1 });
  };

  let periodId: string | undefined;
  if (!allPeriods && selectedPeriodId != null) periodId = selectedPeriodId;

  const { data, isLoading, isFetching, isLoadingError, refetch } = useGetTransactions(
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
    // Só sem dado: um refetch que falha mantém a lista que já está na tela.
    hasError: isLoadingError,
    retry: () => refetch(),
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
