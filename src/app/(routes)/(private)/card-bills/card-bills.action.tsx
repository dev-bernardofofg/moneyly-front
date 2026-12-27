'use client';

import {
  useGetOverviewCardBills,
  useGetOverviewCardBillsHistory,
} from '@/api/generated/hooks/overview/overview';
import { usePendingMarkedDay } from '@/components/cards/bill-payment.action';
import { useAccounts } from '@/hooks/use-accounts';
import { cardBillsParams } from '@/lib/search-params';
import type { CardOption } from '@/types/routes-card-bills.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useQueryStates } from 'nuqs';
import { defaultCardId, selectBillOf, toDay } from './card-bills.helpers';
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
  const [picked, setPicked] = useQueryStates(cardBillsParams, { history: 'replace' });
  const pendingMarkedDay = usePendingMarkedDay();

  let cardId = defaultCardId(cards, open?.bills);
  // Cartão da URL que não está na lista (removido, link velho) volta ao padrão.
  if (picked.card && cards.some((card) => card.id === picked.card)) cardId = picked.card;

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
  if (picked.card === shownId) pickedDue = picked.due;

  let selectedBill = null;
  if (shown) selectedBill = selectBillOf(shown.bills, pickedDue, owedDue);

  let total: number | null = null;
  if (open) total = open.total;

  // Tocar no cartão atual não pode largar o mês preso: o "Desfazer" sairia da tela.
  const selectCard = (id: string) => {
    if (picked.card === id) return;
    // Volta à fatura ainda sendo paga: a devida seguinte no mesmo lugar convidaria a pagar outra.
    setPicked({ card: id, due: pendingMarkedDay(id) });
  };

  const selectBill = (dueDate: string) => {
    if (shownId !== accountId) return;
    setPicked({ card: accountId, due: toDay(dueDate) });
  };

  // Paga, a devida passa para a seguinte: prende a que está na tela para o "Desfazer" ficar.
  // Só no toque: escrever na resposta traria de volta um cartão que a pessoa já deixou.
  const keepBill = () => {
    if (!selectedBill || shownId !== accountId) return;
    setPicked({ card: shownId, due: toDay(selectedBill.dueDate) });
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
