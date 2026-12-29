'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import type { RecurringTransaction, RecurringTransactionListItem } from '@/api/generated';
import { RefreshCcw } from 'lucide-react';
import { BlockError } from '@/components/states/block-error';
import { RecurringSummary } from './recurring-summary';
import { RecurringTransactionTable } from './recurring-transaction.table';
import { useRecurringTransactionsAction } from './recurring-transaction.action';
import { NEW_RECURRING_WORDS } from './recurring-transaction.constant';

const RecurringTransactionsPage = () => {
  const {
    data: recurringTransactions,
    activeData,
    activeLoading,
    isLoading,
    hasError,
    activeError,
    retry,
    names,
    paginationParams,
    setPaginationParams,
  } = useRecurringTransactionsAction();
  let items: RecurringTransactionListItem[] = [];
  if (recurringTransactions?.data != null) items = recurringTransactions.data;
  let activeItems: RecurringTransaction[] = [];
  if (activeData?.data != null) activeItems = activeData.data;
  let total = 0;
  if (recurringTransactions?.pagination?.total != null) {
    total = recurringTransactions.pagination.total;
  }
  let totalPages = 0;
  if (recurringTransactions?.pagination?.totalPages != null) {
    totalPages = recurringTransactions.pagination.totalPages;
  }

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
      <StaggeredFade
        variant="page"
        className="grid grid-rows-[auto_auto] content-start"
        itemClassNames={['min-w-0', undefined]}
      >
        <RecurringSummary
          recurringTransactions={activeItems}
          loading={activeLoading}
          unavailable={activeError}
        />
        {hasError || activeError ? (
          <BlockError message="Não foi possível carregar as recorrentes." onRetry={retry} />
        ) : (
          <RecurringTransactionTable
            isLoading={isLoading}
            recurringTransactions={items}
            names={names}
            tableOptions={{
              pagination: {
                ...paginationParams,
                total,
                totalPages,
              },
            }}
            onPaginationChange={setPaginationParams}
          />
        )}
      </StaggeredFade>
    </Fade>
  );
};

export default RecurringTransactionsPage;
