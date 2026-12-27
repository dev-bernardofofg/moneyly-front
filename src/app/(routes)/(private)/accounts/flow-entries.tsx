import { getGetTransactionsQueryOptions } from '@/api/generated/hooks/transactions/transactions';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { transactionsHref } from '@/lib/search-params';
import type { IFlowEntriesProps } from '@/types/routes-accounts.type';
import { useQueries } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ENTRIES_ERROR_MESSAGE,
  ENTRIES_LIMIT,
  ENTRIES_LIST_LABEL,
  NO_ENTRIES_MESSAGE,
  SEE_TRANSACTIONS_LABEL,
} from './accounts.constant';
import { accountInfo } from './money-flow-parts.helpers';
import { dayMonth } from './money-flow-panel.helpers';

export const FlowEntries = ({ flow, type, categoryId, accountIds }: IFlowEntriesProps) => {
  // Um pedido por conta: sem o filtro de conta a lista traria também as compras do cartão.
  const queries = useQueries({
    queries: accountIds.map((accountId) =>
      getGetTransactionsQueryOptions({
        page: 1,
        limit: ENTRIES_LIMIT,
        sort: 'amount',
        periodId: flow.periodId,
        type,
        category: categoryId,
        accountId,
      })
    ),
  });
  const failed = queries.some(
    (query) => query.isError || (query.fetchStatus === 'paused' && query.isPending)
  );
  // Com uma conta faltando, as "maiores" estariam erradas: ou todas, ou nenhuma.
  const complete = queries.every((query) => query.data);
  const rows = queries
    .flatMap((query) => {
      if (!query.data) return [];
      return query.data.data;
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, ENTRIES_LIMIT);
  const retry = () => queries.forEach((query) => query.refetch());

  return (
    <div className="flex flex-col gap-3">
      {failed && <BlockError message={ENTRIES_ERROR_MESSAGE} onRetry={retry} className="py-0" />}
      {!failed && !complete && <Skeleton className="h-32 w-full" />}
      {complete && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">{NO_ENTRIES_MESSAGE}</p>
      )}
      {complete && rows.length > 0 && (
        <ul aria-label={ENTRIES_LIST_LABEL} className="max-h-72 divide-y overflow-y-auto">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {dayMonth(row.date)}
              </span>
              <span className="min-w-0 flex-1 break-words">{row.title}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(row.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col items-start gap-1">
        {accountIds.map((accountId) => (
          <Link
            key={accountId}
            href={transactionsHref({ type, account: accountId, category: categoryId })}
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary-strong underline-offset-2 hover:underline md:min-h-8"
          >
            {accountIds.length > 1
              ? `${SEE_TRANSACTIONS_LABEL}, ${accountInfo(flow, accountId).name}`
              : SEE_TRANSACTIONS_LABEL}
          </Link>
        ))}
      </div>
    </div>
  );
};
