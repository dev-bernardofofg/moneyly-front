'use client';

import { Fade } from '@/components/motions/fade';
import { SwapFade } from '@/components/motions/swap-fade';
import { BlockError } from '@/components/states/block-error';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IOvertimeListSummary, OvertimeView } from '@/types/routes-overtime.type';
import { useRef, useState } from 'react';
import { OvertimeEmptyMonth } from './overtime-empty-month';
import { OvertimeHeader } from './overtime-header';
import { shiftMonth } from './overtime-month-navigator.helpers';
import { OvertimeRhythmView } from './overtime-rhythm-view';
import { OvertimeSkeleton } from './overtime-skeleton';
import { OvertimeToolbar } from './overtime-toolbar';
import { useOvertimeAction } from './overtime.action';
import {
  HISTORY_ERROR_MESSAGE,
  MINUTES_PER_HOUR,
  MONTH_NAME_PATTERN,
  TOTAL_LABEL,
} from './overtime.constant';
import {
  companyLabel,
  formatHoursShort,
  formatMonth,
  totalAmount,
  totalMinutes,
} from './overtime.helpers';
import { OvertimeTable } from './overtime.table';
import { useOvertimeExport } from './use-overtime-export';

const OvertimePage = () => {
  const [view, setView] = useState<OvertimeView>('rhythm');
  const tabsRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const overtime = useOvertimeAction();
  const { monthYear, records, companyId, selectedDay } = overtime;

  const slice = overtime.slices.find((item) => item.companyId === companyId);
  let companyName: string | null = null;
  if (slice) companyName = companyLabel(slice.name, slice.isRemoved);
  const { isExportingPdf, exportCsv, exportPdf } = useOvertimeExport({
    monthYear,
    companyId,
    companyName: slice?.name,
  });

  const isReady = !overtime.isLoading && !overtime.hasError;
  let count: number | null = null;
  if (isReady) count = records.length;
  const minutes = totalMinutes(records);
  const amount = totalAmount(records);
  let summary: IOvertimeListSummary | null = null;
  if (isReady && view === 'list' && records.length > 0) {
    summary = {
      totals: `${formatHoursShort(minutes)} · ${FN_UTILS_NUMBERS.formatCurrency(amount)}`,
      salaryMonth: formatMonth(shiftMonth(monthYear, 1), MONTH_NAME_PATTERN),
    };
  }
  let totalLabel = TOTAL_LABEL;
  if (companyName) totalLabel = `${TOTAL_LABEL} · ${companyName}`;

  const focusTab = (target: OvertimeView) => {
    tabsRef.current?.querySelector<HTMLElement>(`[data-view="${target}"]`)?.focus();
  };

  const clearCompany = () => {
    overtime.clearCompany();
    // O chip some com o foco dentro.
    focusTab(view);
  };

  // Só abre a página: o destaque é de quem tocou no dia, nunca do padrão.
  const seeList = () => {
    overtime.openDayPage();
    setView('list');
    focusTab('list');
  };

  let otherView: OvertimeView = 'list';
  if (view === 'list') otherView = 'rhythm';

  // Sem deslocamento na lista: um translate, mesmo de passagem, prende a paginação fixa dentro dela.
  let swapClass: string | undefined;
  if (view === 'list') swapClass = 'translate-none!';

  return (
    <Fade>
      <OvertimeHeader
        monthYear={monthYear}
        isExportingPdf={isExportingPdf}
        onPdf={exportPdf}
        onCsv={exportCsv}
        onCompanyRemoved={overtime.forgetRemovedCompany}
      />
      {/* pb-28 até 996 px, por causa do FAB; acima, sobrar espaço faria a tela rolar. */}
      <Tabs
        value={view}
        onValueChange={(value) => setView(value as OvertimeView)}
        className="grid min-h-0 grid-cols-[minmax(0,1fr)] content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 md:pb-4"
      >
        <OvertimeToolbar
          monthYear={monthYear}
          onChangeMonth={overtime.setMonthYear}
          isStacked={isMobile || isTablet}
          summary={summary}
          companyName={companyName}
          onClearCompany={clearCompany}
          count={count}
          tabsRef={tabsRef}
        />
        <TabsContent value={view} className="mt-0 min-w-0">
          {overtime.hasError && (
            <BlockError
              message={HISTORY_ERROR_MESSAGE}
              onRetry={overtime.retry}
              isRetrying={overtime.isRetrying}
            />
          )}
          {overtime.isLoading && !overtime.hasError && <OvertimeSkeleton />}
          {isReady && (
            <SwapFade swapKey={view} className={swapClass}>
              {view === 'rhythm' ? (
                <OvertimeRhythmView
                  monthYear={monthYear}
                  today={overtime.today}
                  isMobile={isMobile}
                  scopedRecords={overtime.scopedRecords}
                  records={records}
                  history={overtime.history}
                  slices={overtime.slices}
                  companies={overtime.companies}
                  companyId={companyId}
                  companyName={companyName}
                  selectedDay={selectedDay}
                  nextPayment={overtime.nextPayment}
                  isForecastLoading={overtime.isForecastLoading}
                  onSelectMonth={overtime.setMonthYear}
                  onToggleCompany={overtime.toggleCompany}
                  onPickDay={overtime.pickDay}
                  onRemove={overtime.removeRecord}
                  onSeeList={seeList}
                  onHoldDay={overtime.holdDay}
                />
              ) : (
                <OvertimeTable
                  records={overtime.pageRecords}
                  totals={{ hours: minutes / MINUTES_PER_HOUR, amount }}
                  totalLabel={totalLabel}
                  companies={overtime.companies}
                  pickedDay={overtime.pickedDay}
                  onRemove={overtime.removeRecord}
                  onRowRemoved={() => focusTab('list')}
                  tableOptions={{ pagination: overtime.paginationParams }}
                  onPaginationChange={overtime.setPaginationParams}
                  emptyState={<OvertimeEmptyMonth monthYear={monthYear} />}
                />
              )}
            </SwapFade>
          )}
        </TabsContent>
        {/* A outra aba também precisa do painel que o aria-controls dela aponta. */}
        <TabsContent value={otherView} forceMount hidden />
      </Tabs>
    </Fade>
  );
};

export default OvertimePage;
