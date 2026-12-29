import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { useAccounts } from '@/hooks/use-accounts';
import { usePagination } from '@/hooks/use-pagination';
import type { ICommitmentNames } from '@/types/routes-recurring-transactions.type';
import { keepPreviousData } from '@tanstack/react-query';
import { RECURRING_SUMMARY_LIMIT } from './recurring-transaction.constant';

export const useCommitmentNames = (): ICommitmentNames => {
  const { data: categories } = useGetCategories();
  const { nameById, defaultAccountId } = useAccounts();
  const categoryList = categories?.data || [];
  return {
    categoryNames: new Map(categoryList.map(({ id, name }) => [id || '', name || ''])),
    accountNames: nameById,
    defaultAccountId,
  };
};

export const useRecurringTransactionsAction = () => {
  const { paginationParams, setPaginationParams } = usePagination();

  const { data, isLoading, isPlaceholderData, isLoadingError, refetch } =
    useGetRecurringTransactions(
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

  const names = useCommitmentNames();

  return {
    names,
    data,
    activeData,
    activeLoading,
    // Releitura da mesma página não troca a tabela pelo carregando: o foco e a edição se perderiam.
    isLoading: isLoading || isPlaceholderData,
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
