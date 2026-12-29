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
import { useIsBelowXl } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import type { ICommitment, IRecurringStage } from '@/types/routes-recurring-transactions.type';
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
  const {
    data,
    isLoading,
    hasError,
    isRefetchError,
    retry,
    names,
    paginationParams,
    setPaginationParams,
  } = useRecurringTransactionsAction();
  const currentPeriod = useCurrentPeriod();
  const focus = useRecurringFocus();
  const { isDialogOpen, closeEmptiedDialog, setStartRegion } = focus;
  const isBelowXl = useIsBelowXl();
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

  let stage: IRecurringStage = 'table';
  if (!data) stage = 'loading';
  else if (isEmpty) stage = 'start';

  const hasNoSuggestion = suggestions.suggestions.length === 0;
  // Cadastrado o lote, as sugestões podem voltar vazias antes de a lista chegar.
  const isAwaitingList = suggestions.isRegistering && hasNoSuggestion;
  // Lista vazia que não pôde ser relida, sem sugestão, não prova que não há recorrente.
  const isStaleEmpty = isEmpty && isRefetchError && hasNoSuggestion && !suggestions.isRegistering;

  // Cadastrada à mão a última sugestão, o diálogo ficaria aberto e vazio.
  if (isDialogOpen && data && hasNoSuggestion && !suggestions.isRegistering) closeEmptiedDialog();

  // A barra de páginas só aparece quando a lista não cabe inteira (ou para voltar de uma página vazia).
  let paginationTotal = 0;
  if (total > paginationParams.limit || paginationParams.page > 1) paginationTotal = total;

  const list = (
    <SwapFade key="list" swapKey={stage} className="min-w-0">
      {stage === 'loading' && (
        <div role="status" aria-label={SCREEN_WORDS.loadingList}>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      )}
      {stage === 'start' && (
        <div
          ref={setStartRegion}
          role="group"
          aria-label={SCREEN_WORDS.startRegion}
          tabIndex={-1}
          className="rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RecurringStart suggestions={suggestions} />
        </div>
      )}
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
  );

  // O título da tabela ocupa 44 px: o medidor começa na altura do cartão dela.
  const overview = (
    <div
      key="overview"
      className={cn('order-first min-w-0 xl:order-none', stage === 'table' && 'xl:pt-11')}
    >
      <RecurringOverview
        commitments={commitments}
        currentPeriod={currentPeriod}
        isLoading={!data || (isEmpty && (suggestions.isLoading || isAwaitingList))}
        isPartial={total > items.length}
        selectedDay={selectedDay}
        highlightedId={highlightedId}
        onSelectDay={setSelectedDay}
      />
    </div>
  );

  // Empilhado, o medidor e o calendário vêm antes da lista também na leitura e no Tab. Só depois
  // dos dados: o HTML do servidor não sabe a largura.
  let content = [list, overview];
  if (isBelowXl && data) content = [overview, list];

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
        {hasError || isStaleEmpty ? (
          <BlockError message={SCREEN_WORDS.listError} onRetry={retry} />
        ) : (
          <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_356px]">{content}</div>
        )}
      </StaggeredFade>
    </Fade>
  );
};

export default RecurringTransactionsPage;
