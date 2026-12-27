import { usePeriod } from '@/contexts/period-provider';
import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';
import { compareDesc } from 'date-fns';
import { useEffect } from 'react';
import { usePagination } from './use-pagination';

export const usePeriods = () => {
  const { selectedPeriodId, setSelectedPeriodId, periods, setPeriods, loading, setLoading } =
    usePeriod();

  const { paginationParams, setPaginationParams } = usePagination();

  const { data: periodsData, isLoading: periodsLoading } = useGetUserFinancialPeriods();

  useEffect(() => {
    if (!periodsData?.data) return;
    const sorted = [...periodsData.data]
      .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
      .sort((a, b) => compareDesc(a.startDate, b.startDate));
    setPeriods(sorted);
  }, [periodsData, setPeriods]);

  useEffect(() => {
    setLoading(periodsLoading);
  }, [periodsLoading, setLoading]);

  const handlePeriodSelect = (periodId: string) => {
    setSelectedPeriodId(periodId);
    // Só na escolha do usuário: o id também muda na hidratação, e isso não pode apagar ?page=.
    // Já na primeira página, escrever só apagaria o history.state da entrada (o caminho em Contas).
    if (paginationParams.page !== 1) setPaginationParams({ page: 1 });
  };

  return {
    periods,
    selectedPeriodId,
    onPeriodSelect: handlePeriodSelect,
    loading: loading || periodsLoading,
  };
};
