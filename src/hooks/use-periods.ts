import { usePeriod } from '@/contexts/period-provider';
import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';
import { useEffect } from 'react';
import { usePagination } from './use-pagination';
import { toPeriod } from './use-periods.helpers';

export const usePeriods = () => {
  const { selectedPeriodId, setSelectedPeriodId, periods, setPeriods, loading, setLoading } =
    usePeriod();

  const { setPaginationParams } = usePagination();

  const { data: periodsData, isLoading: periodsLoading } = useGetUserFinancialPeriods();

  useEffect(() => {
    if (!periodsData?.data) return;
    const sorted = [...periodsData.data]
      .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    setPeriods(sorted.map(toPeriod));
  }, [periodsData, setPeriods]);

  useEffect(() => {
    setLoading(periodsLoading);
  }, [periodsLoading, setLoading]);

  const handlePeriodSelect = (periodId: string) => {
    setSelectedPeriodId(periodId);
    // Só na escolha do usuário: o id também muda na hidratação, e isso não pode apagar ?page=.
    setPaginationParams({ page: 1 });
  };

  return {
    periods,
    selectedPeriodId,
    onPeriodSelect: handlePeriodSelect,
    loading: loading || periodsLoading,
  };
};
