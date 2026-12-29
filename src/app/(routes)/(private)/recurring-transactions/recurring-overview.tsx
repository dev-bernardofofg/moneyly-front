'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IRecurringOverviewProps } from '@/types/routes-recurring-transactions.type';
import { useState } from 'react';
import { RecurringCalendar } from './recurring-calendar';
import { buildCommitmentCalendar } from './recurring-calendar.helpers';
import { commitmentTotals } from './recurring-commitment.helpers';
import { RecurringGauge } from './recurring-gauge';
import { SCREEN_WORDS } from './recurring-transaction.constant';

export const RecurringOverview = ({
  commitments,
  period,
  isLoading,
  isPartial,
  selectedDay,
  highlightedId,
  onSelectDay,
}: IRecurringOverviewProps) => {
  const [today] = useState(() => FN_UTILS_DATE.today());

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
      <div>
        {isLoading || !period ? (
          <div role="status" aria-label={SCREEN_WORDS.loadingCalendar}>
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        ) : (
          <RecurringCalendar
            weeks={buildCommitmentCalendar({ items: commitments, today, ...period })}
            from={period.from}
            through={period.through}
            selectedDay={selectedDay}
            highlightedId={highlightedId}
            onSelectDay={onSelectDay}
          />
        )}
      </div>
    </div>
  );
};
