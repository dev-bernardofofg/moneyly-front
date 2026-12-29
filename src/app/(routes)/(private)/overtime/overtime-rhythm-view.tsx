import type { IOvertimeRhythmViewProps } from '@/types/routes-overtime.type';
import { CompanyBlocks } from './company-blocks';
import { DayPanel } from './day-panel';
import { MonthColumnsPanel } from './month-columns-panel';
import { OvertimeGaugePanel } from './overtime-gauge-panel';
import { shiftMonth } from './overtime-month-navigator.helpers';
import { describePayment } from './overtime-payment.helpers';
import { averageOf, describeComparison, describeGaugeSummary } from './overtime-summary.helpers';
import { ALL_COMPANIES } from './overtime-filter.constant';
import {
  buildShiftMonth,
  dayOfMonth,
  monthKey,
  recordDay,
  recordsOfMonth,
  totalAmount,
  totalMinutes,
} from './overtime.helpers';
import { PaymentNoteCard } from './payment-note';
import { averageByDay, cumulativeByDay } from './rhythm-chart.helpers';
import { RhythmPanel } from './rhythm-panel';
import { ShiftCalendarPanel } from './shift-calendar-panel';

export const OvertimeRhythmView = ({
  monthYear,
  today,
  isMobile,
  scopedRecords,
  records,
  history,
  slices,
  companies,
  companyId,
  companyName,
  selectedDay,
  nextPayment,
  isForecastLoading,
  onSelectMonth,
  onToggleCompany,
  onPickDay,
  onRemove,
  onSeeList,
}: IOvertimeRhythmViewProps) => {
  let companyKey = ALL_COMPANIES;
  if (companyId) companyKey = companyId;
  const swapKey = `${monthKey(monthYear)}:${companyKey}`;
  const amount = totalAmount(records);
  const average = averageOf(history, monthYear);
  const viewedKey = monthKey(monthYear);
  // Os mesmos meses da média do "Mês a mês".
  const otherMonths = history.filter(
    (month) => month.records.length > 0 && monthKey(month.monthYear) !== viewedKey
  );
  const shiftMonthDays = buildShiftMonth({ viewed: monthYear, records, today });
  const day = shiftMonthDays.days[dayOfMonth(selectedDay) - 1];

  const chart = (
    <div key="chart" className="grid h-[340px] min-w-0 grid-rows-[minmax(0,1fr)] md:h-[386px]">
      <RhythmPanel
        swapKey={swapKey}
        data={{
          viewed: monthYear,
          records,
          previous: recordsOfMonth(scopedRecords, shiftMonth(monthYear, -1)),
          average: averageByDay(otherMonths.map((month) => cumulativeByDay(month.records))),
          averageMonths: otherMonths.length,
          today,
        }}
        selectedDay={selectedDay}
        onSelectDay={onPickDay}
      />
    </div>
  );
  const months = (
    <div
      key="months"
      className="grid h-[260px] min-w-0 grid-rows-[minmax(0,1fr)] tablet:col-span-2 tablet:h-[262px] xl:col-span-1"
    >
      <MonthColumnsPanel
        history={history}
        viewed={monthYear}
        average={average}
        onSelect={onSelectMonth}
      />
    </div>
  );
  const calendar = (
    <div key="calendar" className="grid h-80 min-w-0 grid-rows-[minmax(0,1fr)] tablet:h-[262px]">
      <ShiftCalendarPanel
        swapKey={swapKey}
        month={shiftMonthDays}
        selectedDay={selectedDay}
        onSelectDay={onPickDay}
      />
    </div>
  );
  const dayPanel = (
    <div
      key="day"
      className="grid min-h-[220px] min-w-0 grid-rows-[minmax(0,1fr)] tablet:h-[262px] tablet:min-h-0"
    >
      <DayPanel
        swapKey={swapKey}
        day={day}
        records={records}
        companies={companies}
        onRemove={onRemove}
        onSeeList={onSeeList}
      />
    </div>
  );

  // No celular, registrar e conferir o dia vêm antes das comparações. A ordem é a do DOM, sem `order`,
  // e o dia fica sempre no mesmo pai: remontá-lo ao girar o aparelho fecharia o formulário aberto.
  let top = [chart];
  let bottom = [months, calendar, dayPanel];
  if (isMobile) {
    top = [];
    bottom = [calendar, dayPanel, chart, months];
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:h-[386px] md:grid-cols-[304px_minmax(0,1fr)]">
        <div className="min-w-0 md:h-[386px]">
          <OvertimeGaugePanel
            swapKey={swapKey}
            amount={amount}
            minutes={totalMinutes(records)}
            days={new Set(records.map(recordDay)).size}
            summary={describeGaugeSummary({ records: scopedRecords, viewed: monthYear })}
            comparison={describeComparison({ records: scopedRecords, viewed: monthYear, today })}
          >
            <CompanyBlocks slices={slices} selectedId={companyId} onToggle={onToggleCompany} />
            <PaymentNoteCard
              note={describePayment({ viewed: monthYear, nextPayment, today })}
              monthYear={monthYear}
              amount={amount}
              companyName={companyName}
              isLoading={isForecastLoading}
            />
          </OvertimeGaugePanel>
        </div>
        {top}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 tablet:grid-cols-2 xl:h-[262px] xl:grid-cols-[1.35fr_1fr_0.95fr]">
        {bottom}
      </div>
    </div>
  );
};
