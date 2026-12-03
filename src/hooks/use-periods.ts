import { usePeriod } from '@/contexts/period-provider';
import { useGetUserFinancialPeriods } from '@/api/generated/hooks/user/user';
import { useEffect } from 'react';
import { toPeriod } from './use-periods.helpers';

export const usePeriods = () => {
  const { selectedPeriodId, setSelectedPeriodId, periods, setPeriods, loading, setLoading } =
    usePeriod();

  const { data: periodsData, isLoading: periodsLoading } = useGetUserFinancialPeriods();

  useEffect(() => {
    if (!periodsData?.data) return;
    const sorted = [...periodsData.data]
      .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    setPeriods(sorted.map(toPeriod));
  }, [periodsData, setPeriods]);

  useEffect(() => {
    if (!selectedPeriodId && periods.length > 0) {
      const current = periods.find((p) => p.isCurrent);
      let initial = periods[0];
      if (current != null) initial = current;
      setSelectedPeriodId(initial.id);
    }
  }, [selectedPeriodId, periods, setSelectedPeriodId]);

  useEffect(() => {
    setLoading(periodsLoading);
  }, [periodsLoading, setLoading]);

  const handlePeriodSelect = (periodId: string) => {
    setSelectedPeriodId(periodId);
  };

  return {
    periods,
    selectedPeriodId,
    onPeriodSelect: handlePeriodSelect,
    loading: loading || periodsLoading,
  };
};
