'use client';

import { useGetOvertime, useGetOvertimeSummary } from '@/api/generated/hooks/overtime/overtime';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import { usePagination } from '@/hooks/use-pagination';
import type { MonthYear } from '@/types/routes-overtime.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { currentMonthYear } from './overtime-month-navigator.helpers';

export const useOvertimeAction = (companyId?: string) => {
  const [monthYear, setMonthYearState] = useState<MonthYear>(currentMonthYear);
  const { paginationParams, setPaginationParams } = usePagination();

  const setMonthYear = (next: MonthYear) => {
    setMonthYearState(next);
    setPaginationParams({ page: 1 });
  };

  const {
    data: overtimeData,
    isLoading: isLoadingRecords,
    isFetching: isFetchingRecords,
  } = useGetOvertime(
    {
      month: monthYear.month,
      year: monthYear.year,
      companyId: companyId || undefined,
      page: paginationParams.page,
      limit: paginationParams.limit,
    },
    { query: { placeholderData: keepPreviousData } }
  );

  const { data: summaryData, isLoading: isLoadingSummary } = useGetOvertimeSummary({
    month: monthYear.month,
    year: monthYear.year,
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
    setMonthYear,
  };
};
