import { usePeriod } from '@/contexts/period-provider';
import { useGetTransactions } from '@/api/generated/hooks/transactions/transactions';
import type {
  GetTransactionsQueryParamsSortEnumKey,
  GetTransactionsQueryParamsTypeEnumKey,
} from '@/api/generated/types/GetTransactions';
import { usePagination } from '@/hooks/use-pagination';
import { transactionFilterParams, transactionSortParam } from '@/lib/search-params';
import type { IDateRange } from '@/types/routes-transactions.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useQueryState, useQueryStates } from 'nuqs';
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
  // Na URL para outra tela abrir a lista já filtrada.
  const [filters, setFilters] = useQueryStates(transactionFilterParams, { history: 'replace' });
  const [sort, setSortState] = useQueryState('sort', transactionSortParam);
  const typeFilter = filters.type || undefined;
  const accountFilter = filters.account || undefined;
  const categoryFilter = filters.category || undefined;
  // Local à tela: o período global continua valendo para dashboard e gastos.
  const [allPeriods, setAllPeriodsState] = useState(false);
  const [dateRange, setDateRangeState] = useState<IDateRange | undefined>(undefined);

  // Resultado menor que a página pedida volta vazio, então todo filtro recomeça na página 1.
  const setTypeFilter = (next: GetTransactionsQueryParamsTypeEnumKey | undefined) => {
    setFilters({ type: next || null });
    setPaginationParams({ page: 1 });
  };
  const setAccountFilter = (next: string | undefined) => {
    setFilters({ account: next || null });
    setPaginationParams({ page: 1 });
  };
  const removeCategoryFilter = () => {
    setFilters({ category: null });
    setPaginationParams({ page: 1 });
  };
  const setSort = (next: GetTransactionsQueryParamsSortEnumKey) => {
    setSortState(next);
    setPaginationParams({ page: 1 });
  };
  const setAllPeriods = (next: boolean) => {
    setAllPeriodsState(next);
    if (next) setDateRangeState(undefined);
    setPaginationParams({ page: 1 });
  };
  const setDateRange = (next: IDateRange | undefined) => {
    setDateRangeState(next);
    if (next) setAllPeriodsState(false);
    setPaginationParams({ page: 1 });
  };
  const clearFilters = () => {
    setFilters(null);
    setDateRangeState(undefined);
    setPaginationParams({ page: 1 });
  };

  let periodId: string | undefined;
  if (!allPeriods && !dateRange && selectedPeriodId != null) periodId = selectedPeriodId;

  const { data, isLoading, isLoadingError, isPending, isPlaceholderData, fetchStatus, refetch } =
    useGetTransactions(
      {
        page: paginationParams.page,
        limit: paginationParams.limit,
        periodId,
        startDate: dateRange?.from,
        endDate: dateRange?.to,
        type: typeFilter,
        accountId: accountFilter,
        category: categoryFilter,
        sort,
      },
      { query: { placeholderData: keepPreviousData } }
    );

  // Offline o request fica pausado: sem loading nem erro, e sem resposta para estes filtros.
  const isUnanswered = fetchStatus === 'paused' && (isPending || isPlaceholderData);

  return {
    data,
    // Reler os mesmos filtros não esconde a tabela: trocar a categoria de uma linha a faria sumir.
    isLoading: isLoading || isPlaceholderData,
    // Só sem resposta para os filtros atuais: um refetch que falha ou pausa mantém a lista na tela.
    hasError: isLoadingError || isUnanswered,
    retry: () => refetch(),
    paginationParams,
    setPaginationParams,
    typeFilter,
    setTypeFilter,
    accountFilter,
    setAccountFilter,
    categoryFilter,
    removeCategoryFilter,
    sort,
    setSort,
    allPeriods,
    setAllPeriods,
    hasFilters:
      typeFilter != null || accountFilter != null || categoryFilter != null || dateRange != null,
    hasPeriod: periodId != null,
    clearFilters,
    dateRange,
    setDateRange,
  };
};
