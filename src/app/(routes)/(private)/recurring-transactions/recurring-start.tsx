'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { EmptyState } from '@/components/states/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import type { IRecurringStartProps } from '@/types/routes-recurring-transactions.type';
import { RefreshCcw } from 'lucide-react';
import { RecurringSuggestions } from './recurring-suggestions';
import { NEW_RECURRING_WORDS, SCREEN_WORDS } from './recurring-transaction.constant';

export const RecurringStart = ({ suggestions }: IRecurringStartProps) => {
  if (suggestions.hasError) {
    return <BlockError message={SCREEN_WORDS.suggestionsError} onRetry={suggestions.retry} />;
  }

  // Cadastrado o lote, as sugestões podem voltar vazias antes de a lista chegar.
  const isAwaitingList = suggestions.isRegistering && suggestions.suggestions.length === 0;

  if (suggestions.isLoading || isAwaitingList) {
    return (
      <div role="status" aria-label={SCREEN_WORDS.loadingList}>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (suggestions.suggestions.length > 0) return <RecurringSuggestions {...suggestions} />;

  return (
    <EmptyState
      Icon={RefreshCcw}
      title={SCREEN_WORDS.emptyTitle}
      description={SCREEN_WORDS.emptyDescription}
    >
      <BaseDialog
        title={NEW_RECURRING_WORDS.title}
        description={NEW_RECURRING_WORDS.description}
        trigger={<BaseButton clickAction="create">{NEW_RECURRING_WORDS.title}</BaseButton>}
      >
        <UpsertTransactionRecurringForm />
      </BaseDialog>
    </EmptyState>
  );
};
