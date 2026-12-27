'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { queryClient } from '@/contexts';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { useAccounts } from '@/hooks/use-accounts';
import { CustomAxiosError } from '@/types/error.type';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DescriptionPopover } from '@/components/elements/description-popover';
import { PencilIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import type { ITransactionTableProps } from '@/types/routes-transactions.type';
import { useDeleteTransactionsId } from '@/api/generated/hooks/transactions/transactions';

export const TransactionTable = ({
  transactions,
  tableOptions,
  onPaginationChange,
  isLoading,
  emptyState,
}: ITransactionTableProps) => {
  const { nameById } = useAccounts();
  const accountNameOf = (accountId: string) => {
    const name = nameById.get(accountId);
    if (name == null) return '—';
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
      mobileCard={(item) => {
        const isIncome = item.type === 'income';
        return (
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words font-medium leading-snug">{item.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {item.category?.name || 'Nenhuma categoria'} · {accountNameOf(item.accountId)}
              </p>
              <p className="text-xs text-muted-foreground">
                {FN_UTILS_DATE.formatInBusinessTZ(item.date, 'dd/MM/yyyy')}
                {item.recurringTransactionId && ' · Recorrente'}
              </p>
              {item.description && (
                <p className="line-clamp-2 break-words text-xs text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            <span
              className={cn(
                'shrink-0 text-[15px] font-semibold tabular-nums',
                isIncome ? 'text-income-strong' : 'text-expense-strong'
              )}
            >
              <span className="sr-only">{isIncome ? 'Entrada de ' : 'Saída de '}</span>
              {isIncome ? '+' : '−'} {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
            </span>
          </div>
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
          cell: (_, item) => (
            <span className="text-sm font-medium tabular-nums text-muted-foreground">
              {FN_UTILS_DATE.formatInBusinessTZ(item.date, 'dd/MM/yyyy')}
            </span>
          ),
        },
        {
          header: 'Título',
          accessorKey: 'title',
          cell: (_, item) => {
            return (
              <div className="flex items-center gap-2 text-[15px] font-medium text-foreground">
                <span>{item.title}</span>
                {item.recurringTransactionId && (
                  <Badge
                    variant="outline"
                    className="text-xs px-1.5 py-0 h-5 font-normal border-primary/40 text-primary-strong"
                  >
                    Recorrente
                  </Badge>
                )}
                <DescriptionPopover text={item.description || 'Nenhuma descrição'} />
              </div>
            );
          },
        },
        {
          header: 'Categoria',
          accessorKey: 'category',
          cell: (_, item) => {
            return (
              <Badge variant="secondary" className="text-xs font-medium">
                {item.category?.name || 'Nenhuma categoria'}
              </Badge>
            );
          },
        },
        {
          header: 'Conta',
          accessorKey: 'accountId',
          cell: (_, item) => (
            <span className="text-sm font-medium text-muted-foreground">
              {accountNameOf(item.accountId)}
            </span>
          ),
        },
        {
          header: 'Valor',
          accessorKey: 'amount',
          className: 'text-right',
          cell: (_, item) => {
            const isIncome = item.type === 'income';
            return (
              <span
                className={cn(
                  'text-[15px] font-semibold tabular-nums',
                  isIncome ? 'text-income-strong' : 'text-expense-strong'
                )}
              >
                {isIncome ? '+' : '−'} {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
              </span>
            );
          },
        },
      ]}
    />
  );
};
