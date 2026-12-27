'use client';

import { useGetOvertime, useGetOvertimeSummary } from '@/api/generated/hooks/overtime/overtime';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import { usePagination } from '@/hooks/use-pagination';
import type { IMonthYear } from '@/types/routes-overtime.type';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { ALL_COMPANIES } from './overtime-filter.constant';
import { currentMonthYear } from './overtime-month-navigator.helpers';

export const useOvertimeAction = () => {
  const [monthYear, setMonthYearState] = useState<IMonthYear>(currentMonthYear);
  const [companyFilter, setCompanyFilterState] = useState(ALL_COMPANIES);
  const { paginationParams, setPaginationParams } = usePagination();

  const setMonthYear = (next: IMonthYear) => {
    setMonthYearState(next);
    setPaginationParams({ page: 1 });
  };

  const setCompanyFilter = (next: string) => {
    setCompanyFilterState(next);
    setPaginationParams({ page: 1 });
  };

  let companyId: string | undefined;
  if (companyFilter !== ALL_COMPANIES) companyId = companyFilter;

  const {
    data: overtimeData,
    isLoading: isLoadingRecords,
    isFetching: isFetchingRecords,
    isLoadingError: recordsError,
    refetch: refetchRecords,
  } = useGetOvertime(
    {
      month: monthYear.month,
      year: monthYear.year,
      companyId,
      page: paginationParams.page,
      limit: paginationParams.limit,
    },
    { query: { placeholderData: keepPreviousData } }
  );

  const {
    data: summaryData,
    isLoading: isLoadingSummary,
    isLoadingError: summaryError,
    refetch: refetchSummary,
  } = useGetOvertimeSummary({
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
    hasError: recordsError || summaryError,
    retry: () => {
      if (recordsError) refetchRecords();
      if (summaryError) refetchSummary();
    },
    paginationParams,
    setPaginationParams,
    monthYear,
    setMonthYear,
    companyFilter,
    companyId,
    setCompanyFilter,
  };
};
