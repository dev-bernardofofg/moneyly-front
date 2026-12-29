'use client';

import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { ROUTES } from '@/lib/routes';
import { RefreshCcw } from 'lucide-react';
import { RECURRING_SUMMARY_LIMIT } from '../recurring-transactions/recurring-transaction.constant';
import {
  activeRecurringLabel,
  ADD_RECURRING_LABEL,
  nextRecurringLabel,
  RECURRING_EXPENSE_LABEL,
  RECURRING_INCOME_LABEL,
  RECURRING_SHORTCUT_TITLE,
} from './profile.constant';
import { compactMoney, recurringShortcut, shortcutState, toShortcutQuery } from './profile.helpers';
import { ShortcutBlock } from './shortcut-block';
import { ShortcutTile } from './shortcut-tile';

export const RecurringShortcut = () => {
  const recurring = useGetRecurringTransactions({
    includeInactive: false,
    limit: RECURRING_SUMMARY_LIMIT,
  });
  let summary = recurringShortcut({ items: [], total: 0, hasMore: false });
  if (recurring.data) {
    summary = recurringShortcut({
      items: recurring.data.data,
      total: recurring.data.pagination.total,
      hasMore: recurring.data.pagination.hasNext,
    });
  }

  return (
    <ShortcutTile
      title={RECURRING_SHORTCUT_TITLE}
      href={ROUTES.RECURRING_TRANSACTIONS}
      Icon={RefreshCcw}
      state={shortcutState(toShortcutQuery(recurring))}
      onRetry={() => void recurring.refetch()}
    >
      <div className="flex min-h-0 flex-1 gap-1">
        {summary.count === 0 && <ShortcutBlock tone="empty">{ADD_RECURRING_LABEL}</ShortcutBlock>}
        {summary.count > 0 && summary.income === null && (
          <ShortcutBlock tone="muted">
            <b className="text-base font-bold tabular-nums">
              {activeRecurringLabel(summary.count)}
            </b>
          </ShortcutBlock>
        )}
        {!!summary.income && (
          <ShortcutBlock tone="income" weight={summary.income}>
            <span>
              <span aria-hidden>▲</span> {RECURRING_INCOME_LABEL}
            </span>
            <b className="text-[13px] font-bold tabular-nums tablet:text-base">
              {compactMoney(summary.income)}
            </b>
          </ShortcutBlock>
        )}
        {!!summary.expense && (
          <ShortcutBlock tone="expense" weight={summary.expense}>
            <span>
              <span aria-hidden>▼</span> {RECURRING_EXPENSE_LABEL}
            </span>
            <b className="text-[13px] font-bold tabular-nums tablet:text-base">
              {compactMoney(summary.expense)}
            </b>
          </ShortcutBlock>
        )}
      </div>
      {summary.next && (
        <p className="truncate text-xs text-muted-foreground">
          {nextRecurringLabel(summary.next.title, summary.next.day)}
        </p>
      )}
    </ShortcutTile>
  );
};
