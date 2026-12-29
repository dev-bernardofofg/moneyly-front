import { Button } from '@/components/ui/button';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { IOvertimeToolbarProps } from '@/types/routes-overtime.type';
import { X } from 'lucide-react';
import { OvertimeMonthNavigator } from './overtime-month-navigator';
import { VIEW_TAB_CLASS } from './overtime.constant';

export const OvertimeToolbar = ({
  monthYear,
  onChangeMonth,
  isMobile,
  summary,
  companyName,
  onClearCompany,
  count,
  tabsRef,
}: IOvertimeToolbarProps) => {
  const hasNote = summary !== null || companyName !== null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {isMobile && (
        <div className="w-full">
          <OvertimeMonthNavigator monthYear={monthYear} onChange={onChangeMonth} />
        </div>
      )}
      <TabsList
        ref={tabsRef}
        aria-label="Visão do mês"
        className="h-auto w-full rounded-xl border border-border bg-card p-[3px] tablet:w-auto"
      >
        <TabsTrigger value="rhythm" data-view="rhythm" className={VIEW_TAB_CLASS}>
          Ritmo
        </TabsTrigger>
        <TabsTrigger value="list" data-view="list" className={VIEW_TAB_CLASS}>
          Plantões
          {count !== null && <span className="text-muted-foreground tabular-nums">{count}</span>}
        </TabsTrigger>
      </TabsList>
      {hasNote && (
        <div className="flex flex-wrap items-center gap-2 max-tablet:w-full">
          {summary && (
            <p
              data-testid="list-summary"
              className="text-[13px] text-muted-foreground tabular-nums"
            >
              <strong className="text-[15px] font-semibold text-foreground">
                {summary.totals}
              </strong>
              {` · salário de ${summary.salaryMonth}`}
            </p>
          )}
          {companyName && (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Remover filtro ${companyName}`}
              onClick={onClearCompany}
              className="h-11 max-w-full gap-1.5 md:h-8"
            >
              <span className="truncate">{companyName}</span>
              <X className="size-4" aria-hidden />
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
