'use client';

import {
  useGetOverviewCardBills,
  useGetOverviewCardBillsHistory,
} from '@/api/generated/hooks/overview/overview';
import { useAccounts } from '@/hooks/use-accounts';
import type { CardOption, IPickedBill } from '@/types/routes-card-bills.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { defaultCardId, selectBillOf } from './card-bills.helpers';
import { CardBillsMapper } from './card-bills.mapper';

export const useCardBillsAction = () => {
  const {
    accounts,
    isLoading: accountsLoading,
    isError: hasAccountsError,
    isUnanswered: isAccountsUnanswered,
    retry: retryAccounts,
  } = useAccounts();
  const cards: CardOption[] = accounts
    .filter((account) => account.type === 'credit_card' && account.isActive)
    .map(({ id, name }) => ({ id, name }));
  const openBills = useGetOverviewCardBills();
  const open = openBills.data?.data;
  // Offline o request fica pausado: sem loading nem erro, e sem resposta.
  const isOpenUnanswered = openBills.fetchStatus === 'paused' && openBills.isPending;
  const [picked, setPicked] = useState<IPickedBill | null>(null);

  let cardId = defaultCardId(cards, open?.bills);
  // Cartão escolhido que saiu da lista (removido) volta ao padrão.
  if (picked && cards.some((card) => card.id === picked.accountId)) cardId = picked.accountId;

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
  // Pausado na troca de cartão, o que sobra na tela é o anterior: não vale como resposta.
  const isHistoryUnanswered =
    history.fetchStatus === 'paused' && (history.isPending || history.isPlaceholderData);
  let shown = history.data?.data;
  if (isHistoryUnanswered) shown = undefined;

  // Durante a troca a tela ainda é do cartão anterior: a devida e o pagamento são dele.
  let shownId = accountId;
  if (shown?.accountId) shownId = shown.accountId;

  let shownName = '';
  const shownCard = cards.find((card) => card.id === shownId);
  if (shownCard) shownName = shownCard.name;

  let owedDue: string | null = null;
  const owedBill = open?.bills.find((bill) => bill.accountId === shownId);
  if (owedBill) owedDue = owedBill.dueDate;

  let pickedDue: string | null = null;
  if (picked && picked.accountId === shownId) pickedDue = picked.dueDate;

  let selectedBill = null;
  if (shown) selectedBill = selectBillOf(shown.bills, pickedDue, owedDue);

  let total: number | null = null;
  if (open) total = open.total;

  // Tocar no cartão atual não pode largar o mês preso: o "Desfazer" sairia da tela.
  const selectCard = (id: string) => {
    if (picked && picked.accountId === id) return;
    setPicked({ accountId: id, dueDate: null });
  };

  const selectBill = (dueDate: string) => {
    if (shownId !== accountId) return;
    setPicked({ accountId, dueDate });
  };

  // Paga, a devida passa para a seguinte: prende a que está na tela para o "Desfazer" ficar.
  // A resposta chega depois: não desfaz um mês ou cartão escolhido no meio tempo.
  const keepBill = () => {
    if (!selectedBill) return;
    const kept: IPickedBill = { accountId: shownId, dueDate: selectedBill.dueDate };
    setPicked((current) => {
      if (!current) return kept;
      if (current.accountId !== kept.accountId || current.dueDate) return current;
      return kept;
    });
  };

  return {
    cards,
    cardId: accountId,
    selectCard,
    tiles: CardBillsMapper.toTiles(cards, open?.bills),
    total,
    owedDue,
    shownName,
    selectedBill,
    selectBill,
    keepBill,
    billsLoading: openBills.isLoading,
    billsError: openBills.isError || isOpenUnanswered,
    retryBills: () => openBills.refetch(),
    accountsLoading,
    accountsError: hasAccountsError || isAccountsUnanswered,
    retryAccounts,
    history: shown,
    historyLoading: history.isLoading || openBills.isLoading === true,
    // Trocando de cartão, o anterior fica na tela até o novo chegar.
    historyStale: history.isPlaceholderData === true,
    historyError: history.isError || isHistoryUnanswered,
    retryHistory: () => history.refetch(),
  };
};
