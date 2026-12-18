'use client';

import { usePeriods } from '@/hooks/use-periods';
import { PeriodActions } from '@/components/layout/period-actions';
import { PeriodNavigator } from '@/components/layout/period-navigator';

export const PeriodNavigatorWrapper = () => {
  const { periods, selectedPeriodId, onPeriodSelect, loading } = usePeriods();

  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      <div className="min-w-0 flex-1">
        <PeriodNavigator
          periods={periods}
          selectedPeriodId={selectedPeriodId || ''}
          onPeriodSelect={onPeriodSelect}
          loading={loading}
        />
      </div>
      <PeriodActions />
    </div>
  );
};
