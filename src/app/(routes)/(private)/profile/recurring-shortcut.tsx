'use client';

import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { ROUTES } from '@/lib/routes';
import { RefreshCcw } from 'lucide-react';
import { RECURRING_SUMMARY_LIMIT } from '../recurring-transactions/recurring-transaction.constant';
import {
  activeRecurringLabel,
  ADD_RECURRING_LABEL,
  nextRecurringDayLabel,
  NEXT_RECURRING_PREFIX,
  PAIRED_AMOUNT_CLASS,
  PAIRED_BLOCK_CLASS,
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
      <div className="flex min-h-0 flex-1 flex-wrap gap-1">
        {summary.count === 0 && <ShortcutBlock tone="empty">{ADD_RECURRING_LABEL}</ShortcutBlock>}
        {summary.count > 0 && summary.income === null && (
          <ShortcutBlock tone="muted">
            <b className="text-base font-bold tabular-nums">
              {activeRecurringLabel(summary.count)}
            </b>
          </ShortcutBlock>
        )}
        {!!summary.income && (
          <ShortcutBlock tone="income" weight={summary.income} className={PAIRED_BLOCK_CLASS}>
            <span>
              <span aria-hidden>▲</span> {RECURRING_INCOME_LABEL}
            </span>
            <b className={PAIRED_AMOUNT_CLASS}>{compactMoney(summary.income)}</b>
          </ShortcutBlock>
        )}
        {!!summary.expense && (
          <ShortcutBlock tone="expense" weight={summary.expense} className={PAIRED_BLOCK_CLASS}>
            <span>
              <span aria-hidden>▼</span> {RECURRING_EXPENSE_LABEL}
            </span>
            <b className={PAIRED_AMOUNT_CLASS}>{compactMoney(summary.expense)}</b>
          </ShortcutBlock>
        )}
      </div>
      {/* Só o título corta: a data é o que a linha existe para mostrar. */}
      {summary.next && (
        <p className="flex text-xs text-muted-foreground">
          <span className="min-w-0 truncate">
            {/* Em celular estreito a palavra fixa tomaria o lugar do nome. */}
            <span className="max-[390px]:sr-only">{NEXT_RECURRING_PREFIX} </span>
            {summary.next.title}
          </span>
          <span className="shrink-0 whitespace-pre">{nextRecurringDayLabel(summary.next.day)}</span>
        </p>
      )}
    </ShortcutTile>
  );
};
