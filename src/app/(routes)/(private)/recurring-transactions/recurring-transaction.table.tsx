'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { StatusSwitch } from '@/components/clickable/status-switch';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { queryClient } from '@/contexts';
import { FN_UTILS_DATE } from '@/lib/date';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { CustomAxiosError } from '@/types/error.type';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, PencilIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import type { RecurringTransactionTableProps } from '@/types/routes-recurring-transactions.type';
import {
  getGetRecurringTransactionsQueryKey,
  useDeleteRecurringTransactionsId,
  usePatchRecurringTransactionsIdDeactivate,
  usePatchRecurringTransactionsIdReactivate,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { formatFrequency, isCompletedInstallment, sortByType } from './recurring-transaction.utils';

export const RecurringTransactionTable = ({
  recurringTransactions,
  isLoading,
  tableOptions,
  onPaginationChange,
}: RecurringTransactionTableProps) => {
  const invalidate = () =>
    [getGetRecurringTransactionsQueryKey(), ...freeBalanceQueryKeys()].forEach((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    );

  const { mutate: deactivate } = usePatchRecurringTransactionsIdDeactivate({
    mutation: {
      onSuccess: () => {
        toast.success('Transação recorrente desativada');
        invalidate();
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  const { mutate: activate } = usePatchRecurringTransactionsIdReactivate({
    mutation: {
      onSuccess: () => {
        toast.success('Transação recorrente ativada');
        invalidate();
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  const { mutate: remove } = useDeleteRecurringTransactionsId({
    mutation: {
      onSuccess: () => {
        toast.success('Transação recorrente removida');
        invalidate();
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  const sortedTransactions = sortByType(recurringTransactions);

  return (
    <BaseTable
      data={sortedTransactions}
      groupHeader={(item, previous) => {
        if (previous && previous.type === item.type) return null;
        const isIncome = item.type === 'income';
        return (
          <span
            className={cn(
              'text-[13px] font-semibold',
              isIncome ? 'text-income-strong' : 'text-expense-strong'
            )}
          >
            {isIncome ? 'Entradas' : 'Saídas'}
          </span>
        );
      }}
      paginationLabel="recorrentes"
      emptyMessage="Nenhuma transação recorrente encontrada"
      loading={isLoading}
      pagination={tableOptions.pagination}
      onPaginationChange={onPaginationChange}
      actions={(item) => {
        return (
          <div className="flex items-center gap-2">
            {!isCompletedInstallment(item) && (
              <BaseDialog
                title="Editar recorrente"
                description="Editar transação recorrente"
                trigger={<RowActionButton icon={PencilIcon} label="Editar" />}
              >
                <UpsertTransactionRecurringForm recurringTransaction={item} />
              </BaseDialog>
            )}
            <ConfirmActionForm
              onConfirm={() => remove({ id: item.id })}
              title="Remover recorrente"
              description="Tem certeza que deseja remover esta transação recorrente?"
              trigger={<RowActionButton icon={Trash2} label="Remover" destructive />}
            />
          </div>
        );
      }}
      mobileCard={(item) => {
        const isIncome = item.type === 'income';
        return (
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <p className="line-clamp-2 min-w-0 flex-1 break-words font-medium leading-snug">
                {item.title}
              </p>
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
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-xs text-muted-foreground">
                {formatFrequency(item.frequency, item.dayOfWeek, item.dayOfMonth)} · próxima{' '}
                {item.nextExecution
                  ? FN_UTILS_DATE.formatInBusinessTZ(item.nextExecution, 'dd/MM')
                  : '—'}
              </p>
              <StatusSwitch
                checked={item.isActive}
                label={`${item.isActive ? 'Desativar' : 'Ativar'} ${item.title}`}
                disabled={isCompletedInstallment(item)}
                onToggle={() =>
                  item.isActive ? deactivate({ id: item.id }) : activate({ id: item.id })
                }
              />
            </div>
          </div>
        );
      }}
      columns={[
        {
          header: 'Título',
          accessorKey: 'title',
          cell: (_, item) => (
            <div className="flex items-center gap-1 text-[15px] font-medium text-foreground">
              <span>{item.title}</span>
              {item.description && (
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Ver descrição"
                    className="inline-flex size-6 items-center justify-center"
                  >
                    <Info className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <span>{item.description}</span>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          ),
        },
        {
          header: 'Frequência',
          accessorKey: 'frequency',
          cell: (_, item) => (
            <div className="text-[15px] text-muted-foreground">
              <span>{formatFrequency(item.frequency, item.dayOfWeek, item.dayOfMonth)}</span>
              {item.totalInstallments != null && (
                <span className="block text-xs">
                  {FN_UTILS_NUMBERS.formatInstallments(
                    item.executedInstallments,
                    item.totalInstallments
                  )}
                </span>
              )}
            </div>
          ),
        },
        {
          header: 'Próxima execução',
          accessorKey: 'nextExecution',
          cell: (_, item) => (
            <span className="text-[15px] text-muted-foreground">
              {item.nextExecution
                ? FN_UTILS_DATE.formatInBusinessTZ(item.nextExecution, 'dd/MM/yyyy')
                : '—'}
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
        {
          header: 'Ativo',
          accessorKey: 'isActive',
          cell: (_, item) => (
            <StatusSwitch
              checked={item.isActive}
              label={`${item.isActive ? 'Desativar' : 'Ativar'} ${item.title}`}
              disabled={isCompletedInstallment(item)}
              onToggle={() =>
                item.isActive ? deactivate({ id: item.id }) : activate({ id: item.id })
              }
            />
          ),
        },
      ]}
    />
  );
};
