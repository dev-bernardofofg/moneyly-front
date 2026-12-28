'use client';

import { Button } from '@/components/ui/button';
import { NAVIGATOR_ARROW_CLASS } from '@/constants/navigator.constant';
import type { IOvertimeMonthNavigatorProps } from '@/types/routes-overtime.type';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { reportPeriodLabel } from './overtime-report.helpers';
import { shiftMonth } from './overtime-month-navigator.helpers';

export const OvertimeMonthNavigator = ({ monthYear, onChange }: IOvertimeMonthNavigatorProps) => (
  <div className="flex h-10 w-full items-center gap-1 rounded-[10px] border border-border bg-card px-1 tablet:max-w-[520px]">
    <Button
      variant="ghost"
      size="icon"
      className={NAVIGATOR_ARROW_CLASS}
      onClick={() => onChange(shiftMonth(monthYear, -1))}
      aria-label="Mês anterior"
    >
      <ChevronLeft className="size-[18px] text-muted-foreground" />
    </Button>

    <span aria-live="polite" className="flex-1 text-center text-sm font-medium">
      {reportPeriodLabel(monthYear.month, monthYear.year)}
    </span>

    <Button
      variant="ghost"
      size="icon"
      className={NAVIGATOR_ARROW_CLASS}
      onClick={() => onChange(shiftMonth(monthYear, 1))}
      aria-label="Próximo mês"
    >
      <ChevronRight className="size-[18px] text-muted-foreground" />
    </Button>
  </div>
);
