'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { AdjustPeriodDialog } from '@/components/dialogs/adjust-period-dialog';
import { ClosePeriodDialog } from '@/components/dialogs/close-period-dialog';
import { ReopenPeriodDialog } from '@/components/dialogs/reopen-period-dialog';
import { useOpenPeriod } from '@/hooks/use-open-period';
import { CalendarCheck, CalendarClock, Undo2 } from 'lucide-react';

export const PeriodActions = () => {
  const period = useOpenPeriod();
  if (!period?.expectedEnd) return null;

  return (
    <div className="flex shrink-0 items-center">
      <ClosePeriodDialog
        period={period}
        trigger={
          <BaseButton
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Fechar período"
            title="Fechar período"
          >
            <CalendarCheck className="size-[18px] text-muted-foreground" aria-hidden />
          </BaseButton>
        }
      />
      <AdjustPeriodDialog
        period={period}
        expectedEnd={period.expectedEnd}
        trigger={
          <BaseButton
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Ajustar data prevista"
            title="Ajustar data prevista"
          >
            <CalendarClock className="size-[18px] text-muted-foreground" aria-hidden />
          </BaseButton>
        }
      />
      <ReopenPeriodDialog
        trigger={
          <BaseButton
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Desfazer último fechamento"
            title="Desfazer último fechamento"
          >
            <Undo2 className="size-[18px] text-muted-foreground" aria-hidden />
          </BaseButton>
        }
      />
    </div>
  );
};
