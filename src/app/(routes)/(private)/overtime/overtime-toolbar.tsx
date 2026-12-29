import { Button } from '@/components/ui/button';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { IOvertimeToolbarProps } from '@/types/routes-overtime.type';
import { X } from 'lucide-react';
import { OvertimeMonthNavigator } from './overtime-month-navigator';
import { VIEW_TAB_CLASS } from './overtime.constant';

export const OvertimeToolbar = ({
  monthYear,
  onChangeMonth,
  isStacked,
  summary,
  companyName,
  onClearCompany,
  count,
  tabsRef,
}: IOvertimeToolbarProps) => {
  const navigator = (
    <div key="month" className="w-full tablet:min-w-60 tablet:flex-1 md:w-[340px] md:flex-none">
      <OvertimeMonthNavigator monthYear={monthYear} onChange={onChangeMonth} />
    </div>
  );
  const tabs = (
    <TabsList
      key="tabs"
      ref={tabsRef}
      aria-label="Visão do mês"
      className="h-auto w-full rounded-xl border border-border bg-card p-[3px] tablet:ml-auto tablet:w-auto"
    >
      <TabsTrigger value="rhythm" data-view="rhythm" className={VIEW_TAB_CLASS}>
        Ritmo
      </TabsTrigger>
      <TabsTrigger value="list" data-view="list" className={VIEW_TAB_CLASS}>
        Plantões
        {count !== null && <span className="text-muted-foreground tabular-nums">{count}</span>}
      </TabsTrigger>
    </TabsList>
  );
  const hasNote = summary !== null || companyName !== null;
  const note = hasNote && (
    <div key="note" className={cn('flex flex-wrap items-center gap-2', isStacked && 'w-full')}>
      {summary && (
        <p data-testid="list-summary" className="text-[13px] text-muted-foreground tabular-nums">
          <strong className="text-[15px] font-semibold text-foreground">{summary.totals}</strong>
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
  );

  // A ordem do DOM é a da tela; as chaves evitam remontar, e perder o foco, quando ela muda.
  let items = [navigator, note, tabs];
  if (isStacked) items = [navigator, tabs, note];

  return <div className="flex flex-wrap items-center gap-3">{items}</div>;
};
