'use client';

import { usePeriod } from '@/contexts/period-provider';
import { useGetOvertime, useGetOvertimeSummary } from '@/api/generated/hooks/overtime/overtime';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import { usePagination } from '@/hooks/use-pagination';
import { keepPreviousData } from '@tanstack/react-query';

const getMonthYear = (startDate: string) => {
  const d = new Date(startDate);
  return { month: d.getMonth() + 1, year: d.getFullYear() };
};

export const useOvertimeAction = (companyId?: string) => {
  const { selectedPeriodId, periods } = usePeriod();
  const selectedPeriod = periods.find((p) => p.id === selectedPeriodId);
  const monthYear = selectedPeriod ? getMonthYear(selectedPeriod.startDate) : null;
  let summaryParams = { month: 0, year: 0 };
  if (monthYear != null) summaryParams = monthYear;
  const { paginationParams, setPaginationParams } = usePagination();

  const {
    data: overtimeData,
    isLoading: isLoadingRecords,
    isFetching: isFetchingRecords,
  } = useGetOvertime(
    monthYear
      ? {
          month: monthYear.month,
          year: monthYear.year,
          companyId: companyId || undefined,
          page: paginationParams.page,
          limit: paginationParams.limit,
        }
      : {},
    { query: { enabled: !!monthYear, placeholderData: keepPreviousData } }
  );

  const { data: summaryData, isLoading: isLoadingSummary } = useGetOvertimeSummary(summaryParams, {
    query: { enabled: !!monthYear },
  });

  let records: OvertimeRecord[] = [];
  if (overtimeData?.data != null) records = overtimeData.data;
  let summary: OvertimeSummary | null = null;
  if (summaryData?.data != null) summary = summaryData.data;

  return {
    records,
    pagination: overtimeData?.pagination,
    summary,
    isLoading: isLoadingRecords || isFetchingRecords || isLoadingSummary,
    paginationParams,
    setPaginationParams,
    monthYear,
  };
};
