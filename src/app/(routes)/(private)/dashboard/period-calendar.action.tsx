'use client';

import { useGetTransactions } from '@/api/generated/hooks/transactions/transactions';
import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';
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
import { CALENDAR_ERRORS } from './period-calendar.constant';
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
  // Mesma query do seletor do header: daqui só sai o estado, o período vem do contexto.
  const {
    isPending: isPeriodsPending,
    isLoadingError: hasPeriodsLoadingError,
    fetchStatus: periodsFetchStatus,
    refetch: refetchPeriods,
  } = useGetUserFinancialPeriods();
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

  // Sem período não há grade: sem este aviso, a falha da lista deixaria o esqueleto para sempre.
  const isPeriodUnavailable =
    !period && (hasPeriodsLoadingError || (isPeriodsPending && periodsFetchStatus === 'paused'));
  let errorMessage: string = CALENDAR_ERRORS.spending;
  let retry: () => unknown = () => refetch();
  if (isPeriodUnavailable) {
    errorMessage = CALENDAR_ERRORS.period;
    retry = () => refetchPeriods();
  }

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
    error: isPeriodUnavailable || isLoadingError || (isPending && fetchStatus === 'paused'),
    errorMessage,
    retry,
  };
};
