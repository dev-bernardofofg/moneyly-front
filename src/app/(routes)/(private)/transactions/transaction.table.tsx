'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { queryClient } from '@/contexts';
import { getErrorMessage } from '@/lib/errors';
import { useAccounts } from '@/hooks/use-accounts';
import { CustomAxiosError } from '@/types/error.type';
import { cn } from '@/lib/utils';
import { DescriptionPopover } from '@/components/elements/description-popover';
import { PencilIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import type { ITransactionTableProps } from '@/types/routes-transactions.type';
import { useDeleteTransactionsId } from '@/api/generated/hooks/transactions/transactions';
import { TransactionCategoryMenu } from './transaction-category-menu';
import { TransactionMobileCard } from './transaction-mobile-card';
import { TransactionTagsPopover } from './transaction-tags-popover';
import { UNKNOWN_ACCOUNT_NAME } from './transaction.table.constant';
import {
  dayLabel,
  installmentLabel,
  isSameDay,
  paymentLabel,
  repeatedDayIds,
  weekdayLabel,
} from './transaction.table.helpers';

export const TransactionTable = ({
  transactions,
  tableOptions,
  onPaginationChange,
  isLoading,
  emptyState,
  sort,
  onSortChange,
  categoryFilter,
  onRowLeave,
}: ITransactionTableProps) => {
  const { nameById } = useAccounts();
  const isByDate = sort === 'date';
  let repeatedDays = new Set<string>();
  if (isByDate) repeatedDays = repeatedDayIds(transactions);
  const accountNameOf = (accountId: string) => {
    const name = nameById.get(accountId);
    if (name == null) return UNKNOWN_ACCOUNT_NAME;
    return name;
  };
  const { mutate } = useDeleteTransactionsId({
    mutation: {
      onSuccess: () => {
        toast.success('Transação deletada com sucesso');
        transactionDataQueryKeys().forEach((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        );
      },
      onError: (error: CustomAxiosError) => {
        const errorMessage = getErrorMessage(error);
        toastError(errorMessage);
      },
    },
  });

  return (
    <BaseTable
      data={transactions}
      paginationLabel="transações"
      emptyMessage="Nenhuma transação encontrada"
      emptyState={emptyState}
      pagination={tableOptions.pagination}
      onPaginationChange={onPaginationChange}
      loading={isLoading}
      keyExtractor={(item) => item.id || ''}
      mobileCard={(item) => (
        <TransactionMobileCard
          transaction={item}
          accountName={accountNameOf(item.accountId)}
          showDate={!isByDate}
        />
      )}
      mobileGroupHeader={(item, previous) => {
        if (!isByDate || isSameDay(item, previous)) return null;
        return (
          <span className="text-xs font-semibold text-muted-foreground">
            {weekdayLabel(item.date)}, {dayLabel(item.date)}
          </span>
        );
      }}
      actions={(item) => (
        <div className="flex items-center gap-2">
          <BaseDialog
            title="Editar transação"
            description="Editar transação"
            trigger={<RowActionButton icon={PencilIcon} label="Editar" />}
          >
            <UpsertTransactionForm transaction={item} />
          </BaseDialog>
          <ConfirmActionForm
            onConfirm={() => mutate({ id: item.id || '' })}
            title="Remover transação"
            description="Tem certeza que deseja remover esta transação?"
            trigger={<RowActionButton icon={Trash2} label="Remover" destructive />}
          />
        </div>
      )}
      columns={[
        {
          header: 'Data',
          accessorKey: 'date',
          sort: { isActive: isByDate, onSort: () => onSortChange('date') },
          cell: (_, item) => (
            <span
              className={cn(
                'text-sm font-medium tabular-nums',
                repeatedDays.has(item.id) && 'text-muted-foreground'
              )}
            >
              {dayLabel(item.date)}
              <span className="ml-1.5 hidden text-xs font-normal text-muted-foreground @3xl:inline">
                {weekdayLabel(item.date)}
              </span>
            </span>
          ),
        },
        {
          header: 'Título',
          accessorKey: 'title',
          className: 'w-full',
          cell: (_, item) => {
            const installment = installmentLabel(item);
            const isCleaned = item.displayTitle !== item.title;
            return (
              <div className="flex min-w-40 items-center gap-2 contain-inline-size">
                <span className="truncate text-[15px] font-medium text-foreground">
                  {item.displayTitle}
                </span>
                {installment && (
                  <span className="shrink-0 text-xs text-muted-foreground">{installment}</span>
                )}
                {item.recurringTransactionId && (
                  <span className="shrink-0 text-xs text-muted-foreground">Recorrente</span>
                )}
                {(item.description || isCleaned) && (
                  <DescriptionPopover
                    text={item.description}
                    statementTitle={isCleaned ? item.title : undefined}
                  />
                )}
              </div>
            );
          },
        },
        {
          header: 'Categoria',
          accessorKey: 'category',
          cell: (_, item) => (
            <TransactionCategoryMenu
              transaction={item}
              categoryFilter={categoryFilter}
              onRowLeave={onRowLeave}
            />
          ),
        },
        {
          header: 'Conta',
          accessorKey: 'accountId',
          // As larguras são as que a linha mais cheia pede: abaixo delas o valor sairia da caixa.
          className: 'hidden @min-[57rem]:table-cell',
          cell: (_, item) => {
            const payment = paymentLabel(item);
            return (
              <div className="max-w-28 text-sm leading-tight">
                <p className="truncate">{accountNameOf(item.accountId)}</p>
                {payment && <p className="truncate text-xs text-muted-foreground">{payment}</p>}
              </div>
            );
          },
        },
        {
          header: 'Tags',
          accessorKey: 'tags',
          // Primeira a sair quando a tabela fica estreita: as tags continuam em Editar.
          className: 'hidden @min-[66rem]:table-cell',
          cell: (_, item) => <TransactionTagsPopover transaction={item} />,
        },
        {
          header: 'Valor',
          accessorKey: 'amount',
          className: 'text-right',
          sort: { isActive: !isByDate, onSort: () => onSortChange('amount') },
          cell: (_, item) => {
            const isIncome = item.type === 'income';
            return (
              <span
                className={cn(
                  'text-[15px] font-semibold tabular-nums',
                  isIncome && 'text-income-strong'
                )}
              >
                <span className="sr-only">{isIncome ? 'Entrada de ' : 'Saída de '}</span>
                {isIncome && '+ '}
                {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
              </span>
            );
          },
        },
      ]}
    />
  );
};
