import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { usePagination } from '@/hooks/use-pagination';
import { keepPreviousData } from '@tanstack/react-query';
import { RECURRING_SUMMARY_LIMIT } from './recurring-transaction.constant';

export const useRecurringTransactionsAction = () => {
  const { paginationParams, setPaginationParams } = usePagination();

  const { data, isLoading, isFetching, isLoadingError, refetch } = useGetRecurringTransactions(
    {
      includeInactive: true,
      page: paginationParams.page,
      limit: paginationParams.limit,
    },
    { query: { placeholderData: keepPreviousData } }
  );

  // Os totais mensais precisam de todas as ativas, não só da página atual (máx. 100 no back).
  const {
    data: activeData,
    isLoading: activeLoading,
    isLoadingError: activeError,
    refetch: refetchActive,
  } = useGetRecurringTransactions({
    includeInactive: false,
    limit: RECURRING_SUMMARY_LIMIT,
  });

  return {
    data,
    activeData,
    activeLoading,
    isLoading: isLoading || isFetching,
    hasError: isLoadingError,
    activeError,
    retry: () => {
      if (isLoadingError) refetch();
      if (activeError) refetchActive();
    },
    paginationParams,
    setPaginationParams,
  };
};
