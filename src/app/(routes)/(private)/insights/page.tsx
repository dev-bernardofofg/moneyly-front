'use client';

import { Header } from '@/components/layout/header';
import { PeriodRow } from '@/components/layout/period-row';
import { Fade } from '@/components/motions/fade';
import { BlockError } from '@/components/states/block-error';
import { cn } from '@/lib/utils';
import { useInsightsAction } from './insights.action';
import { INSIGHTS_ERROR_MESSAGE, PAGE_TITLE } from './insights.constant';
import { InsightsSkeleton } from './insights-skeleton';
import { InsightsTotals } from './insights-totals';
import { RiverSection } from './river-section';
import { SubscriptionCandidates } from './subscription-candidates';

const InsightsPage = () => {
  const { view, isLoading, isStale, hasError, retry, ...river } = useInsightsAction();

  return (
    <Fade>
      <Header title={PAGE_TITLE} showPeriod />
      {/* content-start: o Fade dá 1fr de altura; sem isso as linhas do grid esticam os blocos. */}
      <div className="tablet:pb-4 grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4">
        <PeriodRow />
        {hasError && <BlockError message={INSIGHTS_ERROR_MESSAGE} onRetry={retry} />}
        {isLoading && <InsightsSkeleton />}
        {view && (
          <div
            aria-busy={isStale}
            className={cn(
              'grid min-w-0 grid-cols-1 gap-3 transition-opacity duration-200 motion-reduce:transition-none',
              isStale && 'opacity-60'
            )}
          >
            <InsightsTotals insights={view.insights} />
            <RiverSection {...view} {...river} />
          </div>
        )}
        <SubscriptionCandidates />
      </div>
    </Fade>
  );
};

export default InsightsPage;
