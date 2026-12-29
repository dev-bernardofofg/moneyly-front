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
  const { paginationParams, setPaginationParams } = usePagination({
    initialLimit: RECURRING_SUMMARY_LIMIT,
  });

  const {
    data,
    isPending,
    isLoading,
    isPlaceholderData,
    isLoadingError,
    isRefetchError,
    fetchStatus,
    refetch,
  } = useGetRecurringTransactions(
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
    isRefetchError,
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
  const startRef = useRef<HTMLDivElement | null>(null);
  const isFollowingRemoval = useRef(false);
  const hasLeftStart = useRef(false);

  // Vindo das sugestões, a tabela só monta depois: o foco espera o título aparecer.
  const setHeading = (node: HTMLHeadingElement | null) => {
    headingRef.current = node;
    if (!node) return;
    // Cadastrada à mão a primeira, o botão que abriu o diálogo sai junto com a tela inicial.
    const { activeElement } = document;
    const isFocusLost = hasLeftStart.current && (!activeElement || activeElement === document.body);
    hasLeftStart.current = false;
    if (!isWaitingHeading.current && !isFocusLost) return;
    isWaitingHeading.current = false;
    node.focus();
  };

  const focusHeading = () => {
    if (headingRef.current) headingRef.current.focus();
    else isWaitingHeading.current = true;
  };

  const setStartRegion = (node: HTMLDivElement | null) => {
    // O React solta e prende de novo a cada render: só vale o que sobrar quando o título chegar.
    hasLeftStart.current = !node;
    startRef.current = node;
    if (!node || !isFollowingRemoval.current) return;
    isFollowingRemoval.current = false;
    node.focus();
  };

  // Removida a última, a tabela dá lugar às sugestões: o foco segue para lá, antes ou depois da troca.
  const focusAfterRemoval = () => {
    if (startRef.current) {
      startRef.current.focus();
      return;
    }
    isFollowingRemoval.current = true;
    focusHeading();
  };

  return {
    setHeading,
    setStartRegion,
    focusAfterRemoval,
    // Sem tocar em ref: a página chama durante o render.
    closeEmptiedDialog: () => setDialogOpen(false),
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
      // Sem sugestão o botão sai da tela.
      if (!hasRegistered.current && buttonRef.current) buttonRef.current.focus();
      else focusHeading();
    },
  };
};
