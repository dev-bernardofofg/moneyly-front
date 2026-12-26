'use client';

import { useGetTransactions } from '@/api/generated/hooks/transactions/transactions';
import { usePeriod } from '@/contexts/period-provider';
import { useAccounts } from '@/hooks/use-accounts';
import { FN_UTILS_DATE } from '@/lib/date';
import type {
  DashboardBill,
  FreeBalanceEvent,
  ICalendar,
  ICalendarActionInput,
  ICalendarInput,
  NextPayment,
} from '@/types/routes-dashboard.type';
import { useState } from 'react';
import {
  buildCalendar,
  gridBounds,
  latestCoveredDay,
  shownPeriod,
  spentByDay,
} from './period-calendar.helpers';

export const useCalendarAction = ({
  forecast,
  forecastLoading,
  cardBills,
}: ICalendarActionInput) => {
  const { selectedPeriodId, periods } = usePeriod();
  const { accounts } = useAccounts();
  // Ler o relógio a cada render quebraria a pureza: o dia vale enquanto a tela está montada.
  const [today] = useState(() => FN_UTILS_DATE.today());

  const period = shownPeriod(periods, selectedPeriodId);
  const isCurrent = Boolean(period?.isCurrent);

  let bills: DashboardBill[] = [];
  if (cardBills) bills = cardBills.bills;

  // Período não atual não tem contas futuras nem salário.
  let events: FreeBalanceEvent[] = [];
  let nextPayment: NextPayment | null = null;
  if (isCurrent && forecast) {
    events = forecast.freeBalance.events;
    nextPayment = forecast.freeBalance.nextPayment;
  }
  let salaryDay: string | null = null;
  if (nextPayment) salaryDay = FN_UTILS_DATE.businessDay(nextPayment.date);

  let input: ICalendarInput | null = null;
  if (period) {
    input = {
      periodStart: FN_UTILS_DATE.businessDay(period.startDate),
      periodLastDay: FN_UTILS_DATE.lastDayOf(period.endDate),
      today,
      salaryDay,
      isCurrent,
      coveredThrough: latestCoveredDay(accounts),
      spentByDay: new Map(),
      events,
      bills,
    };
  }

  // A grade não depende do gasto: dá para saber o intervalo antes de buscar.
  let startDate: string | undefined;
  let endDate: string | undefined;
  if (input) ({ startDate, endDate } = gridBounds(buildCalendar(input)));

  // O salário e os itens futuros mudam o intervalo: sem esperar, a busca rodaria duas vezes.
  const isWaitingForecast = isCurrent && forecastLoading;
  const { data, isPending, isLoadingError, fetchStatus, refetch } = useGetTransactions(
    { startDate, endDate, type: 'expense' },
    { query: { enabled: input !== null && !isWaitingForecast } }
  );

  let calendar: ICalendar | null = null;
  if (input) calendar = buildCalendar({ ...input, spentByDay: spentByDay(data) });

  return {
    period,
    isCurrent,
    calendar,
    bills,
    events,
    nextPayment,
    salaryDay,
    transactions: data,
    loading: input === null || isWaitingForecast || isPending,
    // Pausada offline não pode aparecer como um período sem gasto.
    error: isLoadingError || (isPending && fetchStatus === 'paused'),
    retry: () => refetch(),
  };
};
