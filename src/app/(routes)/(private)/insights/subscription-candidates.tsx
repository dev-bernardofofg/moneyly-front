'use client';

import { useGetTransactionsSubscriptions } from '@/api/generated/hooks/transactions/transactions';
import { BlockError } from '@/components/states/block-error';
import { RefreshCcw } from 'lucide-react';
import { useId } from 'react';
import {
  SUBSCRIPTIONS_DESCRIPTION,
  SUBSCRIPTIONS_ERROR_MESSAGE,
  SUBSCRIPTIONS_TITLE,
} from './insights.constant';
import { SubscriptionRow } from './subscription-row';

export const SubscriptionCandidates = () => {
  const titleId = useId();
  const query = useGetTransactionsSubscriptions();
  const failed = query.isError || (query.fetchStatus === 'paused' && query.isPending);
  const error = failed && (
    <BlockError message={SUBSCRIPTIONS_ERROR_MESSAGE} onRetry={() => query.refetch()} />
  );
  // Sem esqueleto: o bloco só existe quando há algo a sugerir.
  if (!query.data || query.data.data.length === 0) return error || null;

  return (
    <div>
      {error}
      <section aria-labelledby={titleId} className="glass rounded-2xl border p-4 md:p-5">
        <h2 id={titleId} className="flex items-center gap-2 text-[17px] font-semibold">
          <RefreshCcw className="text-primary-strong size-4" aria-hidden />
          {SUBSCRIPTIONS_TITLE}
        </h2>
        <p className="text-muted-foreground text-xs">{SUBSCRIPTIONS_DESCRIPTION}</p>
        <ul className="divide-border divide-y">
          {query.data.data.map((candidate) => (
            <SubscriptionRow
              key={`${candidate.title}-${candidate.categoryId}-${candidate.firstDate}`}
              candidate={candidate}
            />
          ))}
        </ul>
      </section>
    </div>
  );
};
