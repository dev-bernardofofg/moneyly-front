'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { SwapFade } from '@/components/motions/swap-fade';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import type { RecurringTransactionListItem } from '@/api/generated';
import type { ICommitment } from '@/types/routes-recurring-transactions.type';
import { RefreshCcw } from 'lucide-react';
import { useState } from 'react';
import { toCommitment } from './recurring-commitment.helpers';
import { RecurringOverview } from './recurring-overview';
import { RecurringRegistered } from './recurring-registered';
import { RecurringStart } from './recurring-start';
import { useRecurringSuggestions } from './recurring-suggestions.action';
import {
  useCurrentPeriod,
  useRecurringFocus,
  useRecurringTransactionsAction,
} from './recurring-transaction.action';
import { NEW_RECURRING_WORDS, SCREEN_WORDS } from './recurring-transaction.constant';

const RecurringTransactionsPage = () => {
  const { data, isLoading, hasError, retry, names, paginationParams, setPaginationParams } =
    useRecurringTransactionsAction();
  const currentPeriod = useCurrentPeriod();
  const focus = useRecurringFocus();
  const suggestions = useRecurringSuggestions({ onRegistered: focus.closeAfterRegister });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  let items: RecurringTransactionListItem[] = [];
  let total = 0;
  let totalPages = 0;
  if (data) {
    items = data.data;
    total = data.pagination.total;
    totalPages = data.pagination.totalPages;
  }
  const isEmpty = Boolean(data) && total === 0;

  // Sem recorrente, o medidor e o calendário mostram o que está marcado nas sugestões.
  let commitments: ICommitment[] = items.map((item) => toCommitment(item, names));
  if (isEmpty) commitments = suggestions.chosen;

  let stage = 'table';
  if (!data) stage = 'loading';
  else if (isEmpty) stage = 'start';

  // A barra de páginas só aparece quando a lista não cabe inteira (ou para voltar de uma página vazia).
  let paginationTotal = 0;
  if (total > paginationParams.limit || paginationParams.page > 1) paginationTotal = total;

  return (
    <Fade>
      <Header
        title="Recorrentes"
        actions={[
          <BaseDialog
            key="new-recurring-dialog"
            title={NEW_RECURRING_WORDS.title}
            description={NEW_RECURRING_WORDS.description}
            trigger={<BaseButton clickAction="create">{NEW_RECURRING_WORDS.title}</BaseButton>}
          >
            <UpsertTransactionRecurringForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: RefreshCcw,
            label: NEW_RECURRING_WORDS.title,
            dialogTitle: NEW_RECURRING_WORDS.title,
            dialogDescription: NEW_RECURRING_WORDS.description,
            children: <UpsertTransactionRecurringForm />,
          },
        ]}
      />
      <StaggeredFade variant="page" className="content-start" itemClassNames={['h-auto']}>
        {hasError ? (
          <BlockError message={SCREEN_WORDS.listError} onRetry={retry} />
        ) : (
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_356px]">
            <SwapFade swapKey={stage} className="min-w-0">
              {stage === 'loading' && (
                <div role="status" aria-label={SCREEN_WORDS.loadingList}>
                  <Skeleton className="h-80 w-full rounded-2xl" />
                </div>
              )}
              {stage === 'start' && <RecurringStart suggestions={suggestions} />}
              {stage === 'table' && (
                <RecurringRegistered
                  suggestions={suggestions}
                  focus={focus}
                  recurringTransactions={items}
                  names={names}
                  isLoading={isLoading}
                  selectedDay={selectedDay}
                  onHighlight={setHighlightedId}
                  tableOptions={{
                    pagination: { ...paginationParams, total: paginationTotal, totalPages },
                  }}
                  onPaginationChange={setPaginationParams}
                />
              )}
            </SwapFade>
            {/* Abaixo de lg o medidor e o calendário vêm antes da lista. */}
            <div className="order-first min-w-0 lg:order-none">
              <RecurringOverview
                commitments={commitments}
                currentPeriod={currentPeriod}
                isLoading={!data || (isEmpty && suggestions.isLoading)}
                isPartial={total > items.length}
                selectedDay={selectedDay}
                highlightedId={highlightedId}
                onSelectDay={setSelectedDay}
              />
            </div>
          </div>
        )}
      </StaggeredFade>
    </Fade>
  );
};

export default RecurringTransactionsPage;
