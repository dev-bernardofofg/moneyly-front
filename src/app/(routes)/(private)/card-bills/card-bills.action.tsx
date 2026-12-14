'use client';

import {
  useGetOverviewCardBills,
  useGetOverviewCardBillsHistory,
} from '@/api/generated/hooks/overview/overview';
import { useAccounts } from '@/hooks/use-accounts';
import type { CardOption } from '@/types/routes-card-bills.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { defaultCardId } from './card-bills.helpers';

export const useCardBillsAction = () => {
  const { accounts, isLoading: accountsLoading, isError: accountsError } = useAccounts();
  const cards: CardOption[] = accounts
    .filter((account) => account.type === 'credit_card')
    .map(({ id, name }) => ({ id, name }));
  const openBills = useGetOverviewCardBills();
  const [pickedId, setPickedId] = useState<string | null>(null);

  let cardId = defaultCardId(cards, openBills.data?.data?.bills);
  // Cartão escolhido que saiu da lista (removido) volta ao padrão.
  if (pickedId && cards.some((card) => card.id === pickedId)) cardId = pickedId;

  let accountId = '';
  if (cardId) accountId = cardId;
  // Ao trocar de cartão, mantém o anterior na tela até chegar o novo (sem piscar skeleton).
  const history = useGetOverviewCardBillsHistory(
    { accountId },
    {
      query: {
        // Espera as faturas abertas: sem elas o cartão inicial trocaria depois da primeira busca.
        enabled: accountId !== '' && !openBills.isLoading,
        placeholderData: keepPreviousData,
      },
    }
  );

  return {
    cards,
    cardId: accountId,
    selectCard: setPickedId,
    accountsLoading,
    accountsError,
    history: history.data?.data,
    historyLoading: history.isLoading || openBills.isLoading === true,
    // Trocando de cartão, o anterior fica na tela até o novo chegar.
    historyStale: history.isPlaceholderData === true,
    historyError: history.isError,
    retryHistory: () => history.refetch(),
  };
};
