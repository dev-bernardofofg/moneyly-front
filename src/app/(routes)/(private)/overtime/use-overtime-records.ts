'use client';

import { getGetOvertimeQueryKey } from '@/api/generated/hooks/overtime/overtime';
import type { IOvertimeRecordsState } from '@/types/routes-overtime.type';
import { useQuery } from '@tanstack/react-query';
import { fetchOvertimeRecords } from './overtime-records';
import { OVERTIME_HISTORY_KEY } from './overtime.constant';

export const useOvertimeRecords = (): IOvertimeRecordsState => {
  const { data, isPending, isLoading, isLoadingError, errorUpdateCount, fetchStatus, refetch } =
    useQuery({
      queryKey: [...getGetOvertimeQueryKey(), OVERTIME_HISTORY_KEY],
      queryFn: ({ signal }) => fetchOvertimeRecords({}, signal),
    });

  let records: IOvertimeRecordsState['records'] = null;
  if (data != null) records = data;

  // Sem rede na primeira carga a consulta pausa: não é carregando nem erro para o TanStack.
  const unanswered = fetchStatus === 'paused' && isPending;

  // Ao tentar de novo sem dado, a consulta volta a "pending" e o aviso sumiria com o foco dentro.
  const failedBefore = data === undefined && errorUpdateCount > 0;

  return {
    records,
    isLoading,
    hasError: isLoadingError || unanswered || failedBefore,
    isRetrying: failedBefore && fetchStatus === 'fetching',
    retry: () => {
      refetch();
    },
  };
};
