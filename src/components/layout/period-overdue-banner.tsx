'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { AdjustPeriodDialog } from '@/components/dialogs/adjust-period-dialog';
import { ClosePeriodDialog } from '@/components/dialogs/close-period-dialog';
import { PERIOD_DAY_PATTERN } from '@/forms/period.form.constant';
import { useOpenPeriod } from '@/hooks/use-open-period';
import { FN_UTILS_DATE } from '@/lib/date';

export const PeriodOverdueBanner = () => {
  const period = useOpenPeriod();
  if (!period?.isOverdue || !period.expectedEnd) return null;

  const expectedLastDay = FN_UTILS_DATE.formatLastDay(period.expectedEnd, PERIOD_DAY_PATTERN);

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-highlight px-3 py-2 text-sm text-primary-strong tablet:px-5"
    >
      <p>O período previsto terminou em {expectedLastDay}: feche o período ou ajuste a data.</p>
      <div className="flex gap-2">
        <ClosePeriodDialog
          period={period}
          trigger={<BaseButton size="sm">Fechar período</BaseButton>}
        />
        <AdjustPeriodDialog
          period={period}
          expectedEnd={period.expectedEnd}
          trigger={
            <BaseButton size="sm" variant="outline">
              Ajustar data
            </BaseButton>
          }
        />
      </div>
    </div>
  );
};
