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
            title="Nova recorrente"
            description="Adicione uma nova transação recorrente"
            trigger={<BaseButton clickAction="create">Nova recorrente</BaseButton>}
          >
            <UpsertTransactionRecurringForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: RefreshCcw,
            label: 'Nova recorrente',
            dialogTitle: 'Nova recorrente',
            dialogDescription: 'Adicione uma nova transação recorrente',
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
