import { getGetUserFinancialPeriodsQueryKey } from '@/api/generated/hooks/user/user';
import { usePeriod } from '@/contexts/period-provider';
import { useQueryClient } from '@tanstack/react-query';

export const usePeriodChange = () => {
  const queryClient = useQueryClient();
  const { setSelectedPeriodId } = usePeriod();

  return async (periodId?: string) => {
    // A lista vem antes da seleção: id fora da lista é descartado pelo usePeriods.
    await queryClient.invalidateQueries({ queryKey: getGetUserFinancialPeriodsQueryKey() });
    if (periodId) setSelectedPeriodId(periodId);
    // Mudar o período troca o periodId de lançamentos de qualquer tela. A seleção já mudou, para
    // as telas não buscarem de novo um período que acabou de ser apagado.
    void queryClient.invalidateQueries();
  };
};
