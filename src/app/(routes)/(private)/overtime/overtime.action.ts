'use client';

import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { useGetOverviewForecast } from '@/api/generated/hooks/overview/overview';
import {
  getGetOvertimeQueryKey,
  useDeleteOvertimeId,
} from '@/api/generated/hooks/overtime/overtime';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import { queryClient } from '@/contexts';
import { useCompanies } from '@/hooks/use-companies';
import { usePagination } from '@/hooks/use-pagination';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type { IMonthYear, INextPayment } from '@/types/routes-overtime.type';
import { useState } from 'react';
import { toast } from 'sonner';
import { monthOfDay } from './overtime-month-navigator.helpers';
import {
  buildHistory,
  companySlices,
  defaultDay,
  historyWindow,
  pageOfDay,
  recordsOfMonth,
} from './overtime.helpers';
import { useOvertimeRecords } from './use-overtime-records';

export const useOvertimeAction = () => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const [monthYear, setMonthYearState] = useState<IMonthYear>(() => monthOfDay(today));
  const [chosenCompanyId, setChosenCompanyId] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  // O dia do painel onde se removeu ou editou: fica nele, sem destacar linha como o escolhido.
  const [heldDay, setHeldDay] = useState<string | null>(null);
  const { paginationParams, setPaginationParams } = usePagination();
  const history = useOvertimeRecords();
  const { companies } = useCompanies();
  const { data: forecastData, isLoading: isForecastLoading } = useGetOverviewForecast();

  let allRecords: OvertimeRecord[] = [];
  if (history.records) allRecords = history.records;
  const monthRecords = recordsOfMonth(allRecords, monthYear);

  // Derivado: a escolha só vale quando o mês visto tem registro da empresa.
  let companyId: string | null = null;
  if (monthRecords.some((record) => record.companyId === chosenCompanyId)) {
    companyId = chosenCompanyId;
  }
  // Perdeu o efeito (mês trocado, plantão apagado ou movido): esquece, para não voltar sem toque.
  if (history.records && chosenCompanyId && !companyId) setChosenCompanyId(null);
  let scopedRecords = allRecords;
  if (companyId) scopedRecords = allRecords.filter((record) => record.companyId === companyId);
  const records = recordsOfMonth(scopedRecords, monthYear);

  let selectedDay = defaultDay({ viewed: monthYear, records, today });
  if (heldDay) selectedDay = heldDay;
  if (pickedDay) selectedDay = pickedDay;

  const limit = Math.max(1, paginationParams.limit);
  const total = records.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, paginationParams.page), totalPages);
  const pageRecords = records.slice((page - 1) * limit, page * limit);

  let nextPayment: INextPayment | null = null;
  if (forecastData?.data.freeBalance.nextPayment) {
    nextPayment = forecastData.data.freeBalance.nextPayment;
  }

  const forgetDay = () => {
    setPickedDay(null);
    setHeldDay(null);
    setPaginationParams({ page: 1 });
  };

  const setMonthYear = (next: IMonthYear) => {
    setMonthYearState(next);
    forgetDay();
  };

  const toggleCompany = (id: string) => {
    let next: string | null = id;
    if (id === companyId) next = null;
    setChosenCompanyId(next);
    forgetDay();
  };

  const clearCompany = () => {
    setChosenCompanyId(null);
    forgetDay();
  };

  const forgetRemovedCompany = (id: string) => {
    if (id === companyId) clearCompany();
  };

  const showPageOf = (day: string) => {
    setPaginationParams({ page: pageOfDay({ records, day, limit }) });
  };

  const pickDay = (day: string) => {
    setPickedDay(day);
    showPageOf(day);
  };

  const { mutate: remove } = useDeleteOvertimeId({
    mutation: {
      onSuccess: () => {
        toast.success('Hora extra removida');
        queryClient.invalidateQueries({ queryKey: getGetOvertimeQueryKey() });
        // O próximo pagamento do Saldo Livre soma as horas do mês anterior.
        freeBalanceQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: CustomAxiosError) => {
        toastError(getErrorMessage(error));
      },
    },
  });

  const removeRecord = (id: string) => {
    // Sai o último do filtro: a página guardada na URL não vale para a lista inteira.
    if (companyId && records.length === 1 && records[0].id === id) {
      setPaginationParams({ page: 1 });
    }
    remove({ id });
  };

  return {
    monthYear,
    setMonthYear,
    isLoading: history.records === null && !history.hasError,
    hasError: history.hasError,
    isRetrying: history.isRetrying,
    retry: history.retry,
    scopedRecords,
    history: buildHistory(scopedRecords, historyWindow(monthYear, monthOfDay(today))),
    records,
    companies,
    slices: companySlices(monthRecords, companies),
    companyId,
    toggleCompany,
    clearCompany,
    forgetRemovedCompany,
    pickedDay,
    selectedDay,
    pickDay,
    holdDay: () => setHeldDay(selectedDay),
    openDayPage: () => showPageOf(selectedDay),
    paginationParams: { page, limit, total, totalPages },
    setPaginationParams,
    pageRecords,
    removeRecord,
    nextPayment,
    isForecastLoading,
    today,
  };
};
