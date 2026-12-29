'use client';

import { Section } from '@/components/cards/section';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IPeriodCalendarSectionProps } from '@/types/routes-dashboard.type';
import { useRef, useState } from 'react';
import { CalendarBillsList } from './calendar-bills-list';
import { DUE_DATE_PATTERN } from '@/components/cards/bill-payment.constant';
import { splitBillsBySalary } from './card-bills.helpers';
import { DayDetailDialog } from './day-detail-dialog';
import { useCalendarAction } from './period-calendar.action';
import { PeriodCalendarCell } from './period-calendar-cell';
import { WEEKDAY_LABELS } from '@/constants/calendar.constant';
import { CELL_WORDS } from './period-calendar.constant';
import { describePeriod, expensesOfDay } from './period-calendar.helpers';

export const PeriodCalendarSection = ({
  forecast,
  forecastLoading,
  forecastError,
  onRetryForecast,
  cardBills,
  loading,
  error,
  onRetry,
}: IPeriodCalendarSectionProps) => {
  const {
    period,
    isCurrent,
    calendar,
    bills,
    events,
    nextPayment,
    salaryDay,
    transactions,
    loading: isLoadingGrid,
    error: hasGridError,
    errorMessage: gridErrorMessage,
    retry: retryGrid,
  } = useCalendarAction({ forecast, forecastLoading, cardBills });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const cells = calendar ? calendar.weeks.flat() : [];
  const selected = cells.find(({ day }) => day === selectedDay);
  const showsGrid = !isLoadingGrid && !hasGridError;
  // Com a grade a caminho a lista espera, senão as faturas pulam dela para as células.
  const isPlacingBills = isLoadingGrid && !hasGridError;

  // Sem grade nenhuma fatura está numa célula: todas vão para a lista.
  let listed = splitBillsBySalary(bills, null).before;
  if (calendar && showsGrid) listed = calendar.billsOutside;

  const openDay = (day: string, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setSelectedDay(day);
  };

  // O pagamento pode responder com outro dia já aberto: só fecha o dia que pediu.
  const closeDay = (day: string) =>
    setSelectedDay((current) => {
      if (current === day) return null;
      return current;
    });

  // Sem DialogTrigger o Radix não sabe para onde devolver o foco.
  const returnFocus = (event: Event) => {
    event.preventDefault();
    openerRef.current?.focus();
  };

  return (
    <Section
      title={describePeriod(period)}
      classNameHeader="flex-wrap gap-x-3 gap-y-1 px-3 sm:px-5"
      // Quando a coluna ao lado é mais alta, as semanas crescem em vez de sobrar card vazio.
      classNameContent="flex flex-col"
      // No celular cada pixel conta para as 7 colunas.
      className="flex flex-1 flex-col px-3 sm:px-5"
      action={
        salaryDay && (
          <span className="ml-auto text-sm text-muted-foreground">
            {CELL_WORDS.payday} {FN_UTILS_DATE.formatDay(salaryDay, DUE_DATE_PATTERN)}
          </span>
        )
      }
    >
      {isCurrent && forecastError && !forecast && (
        <BlockError
          className="pt-0"
          message="Não foi possível carregar o que entra e vence."
          onRetry={onRetryForecast}
        />
      )}

      {hasGridError ? (
        <BlockError message={gridErrorMessage} onRetry={retryGrid} />
      ) : isLoadingGrid ? (
        <div aria-label="Carregando calendário">
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-7 grid-rows-[max-content] gap-1 sm:gap-[5px]">
          {WEEKDAY_LABELS.map((label) => (
            // O rótulo de cada célula já diz a data por extenso.
            <span
              key={label}
              aria-hidden
              className="text-center text-[10px] uppercase tracking-wider text-muted-foreground"
            >
              {label}
            </span>
          ))}
          {cells.map((cell) => (
            <PeriodCalendarCell key={cell.day} cell={cell} onOpen={openDay} />
          ))}
        </div>
      )}

      <CalendarBillsList
        data={cardBills}
        bills={listed}
        events={events}
        loading={loading || isPlacingBills}
        error={error}
        onRetry={onRetry}
      />

      <DayDetailDialog
        cell={selected || null}
        expenses={selected?.inRange ? expensesOfDay(transactions, selected.day) : []}
        bills={bills}
        events={events}
        nextPayment={nextPayment}
        onClose={closeDay}
        onCloseAutoFocus={returnFocus}
      />
    </Section>
  );
};
