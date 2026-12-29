'use client';

import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IRecurringOverviewProps } from '@/types/routes-recurring-transactions.type';
import { useState } from 'react';
import { RecurringCalendar } from './recurring-calendar';
import { buildCommitmentCalendar, nextIncomeDay } from './recurring-calendar.helpers';
import { commitmentTotals } from './recurring-commitment.helpers';
import { RecurringGauge } from './recurring-gauge';
import { SCREEN_WORDS } from './recurring-transaction.constant';

export const RecurringOverview = ({
  commitments,
  currentPeriod,
  isLoading,
  isPartial,
  selectedDay,
  highlightedId,
  onSelectDay,
}: IRecurringOverviewProps) => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const { period, hasError, retry } = currentPeriod;

  let calendar = (
    <div role="status" aria-label={SCREEN_WORDS.loadingCalendar}>
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
  if (!isLoading && hasError && !period) {
    calendar = <BlockError message={SCREEN_WORDS.calendarError} onRetry={retry} />;
  }
  if (!isLoading && period) {
    calendar = (
      <RecurringCalendar
        weeks={buildCommitmentCalendar({ items: commitments, today, ...period })}
        from={period.from}
        through={period.through}
        selectedDay={selectedDay}
        highlightedId={highlightedId}
        onSelectDay={onSelectDay}
        nextIncomeDay={nextIncomeDay(commitments, today)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        {isLoading ? (
          <div role="status" aria-label={SCREEN_WORDS.loadingGauge}>
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        ) : (
          <RecurringGauge totals={commitmentTotals(commitments)} isPartial={isPartial} />
        )}
      </div>
      <div>{calendar}</div>
    </div>
  );
};
