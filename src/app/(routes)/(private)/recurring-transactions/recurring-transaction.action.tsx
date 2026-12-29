import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';
import { useAccounts } from '@/hooks/use-accounts';
import { usePagination } from '@/hooks/use-pagination';
import { usePeriods } from '@/hooks/use-periods';
import { FN_UTILS_DATE } from '@/lib/date';
import type {
  ICommitmentNames,
  IRecurringCurrentPeriod,
  IRecurringFocus,
  IRecurringPeriod,
} from '@/types/routes-recurring-transactions.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { RECURRING_LIST_LIMIT } from './recurring-transaction.constant';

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
  const { paginationParams, setPaginationParams } = usePagination({
    initialLimit: RECURRING_LIST_LIMIT,
  });

  const { data, isPending, isLoading, isPlaceholderData, isLoadingError, fetchStatus, refetch } =
    useGetRecurringTransactions(
      {
        includeInactive: true,
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      { query: { placeholderData: keepPreviousData } }
    );

  const names = useCommitmentNames();
  // Pausada offline não tem resposta a caminho: sem isto a tela esperaria para sempre.
  const isUnanswered = fetchStatus === 'paused' && (isPending || isPlaceholderData);

  return {
    names,
    data,
    // Releitura da mesma página não troca a tabela pelo carregando: o foco e a edição se perderiam.
    isLoading: isLoading || isPlaceholderData,
    hasError: isLoadingError || isUnanswered,
    retry: () => {
      refetch();
    },
    paginationParams,
    setPaginationParams,
  };
};

export const useCurrentPeriod = (): IRecurringCurrentPeriod => {
  // A barra do topo desta tela não tem período: sem isto ninguém carregaria a lista.
  const { periods } = usePeriods();
  // Mesma consulta de usePeriods, que não expõe o erro.
  const { data, isError, fetchStatus, refetch } = useGetUserFinancialPeriods();
  const current = periods.find(({ isCurrent }) => isCurrent);
  let period: IRecurringPeriod | null = null;
  if (current) {
    period = {
      from: FN_UTILS_DATE.businessDay(current.startDate),
      through: FN_UTILS_DATE.lastDayOf(current.endDate),
    };
  }
  return {
    period,
    hasError: !data && (isError || fetchStatus === 'paused'),
    retry: () => {
      refetch();
    },
  };
};

export const useRecurringFocus = (): IRecurringFocus => {
  const [isDialogOpen, setDialogOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isWaitingHeading = useRef(false);
  const hasRegistered = useRef(false);

  // Vindo das sugestões, a tabela só monta depois: o foco espera o título aparecer.
  const setHeading = (node: HTMLHeadingElement | null) => {
    headingRef.current = node;
    if (!node || !isWaitingHeading.current) return;
    isWaitingHeading.current = false;
    node.focus();
  };

  const focusHeading = () => {
    if (headingRef.current) headingRef.current.focus();
    else isWaitingHeading.current = true;
  };

  return {
    setHeading,
    focusHeading,
    buttonRef,
    isDialogOpen,
    setDialogOpen: (open) => {
      hasRegistered.current = false;
      setDialogOpen(open);
    },
    closeAfterRegister: () => {
      hasRegistered.current = true;
      setDialogOpen(false);
      focusHeading();
    },
    // Aberto, o diálogo prende o foco: o título só o recebe depois de fechar.
    handleCloseFocus: (event) => {
      event.preventDefault();
      if (hasRegistered.current) focusHeading();
      else buttonRef.current?.focus();
    },
  };
};
