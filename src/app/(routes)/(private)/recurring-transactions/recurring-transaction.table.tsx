'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { queryClient } from '@/contexts';
import { FN_UTILS_DATE } from '@/lib/date';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { CustomAxiosError } from '@/types/error.type';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Info,
  PencilIcon,
  PowerIcon,
  PowerOff,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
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
import { formatFrequency } from './recurring-transaction.utils';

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

  return (
    <BaseTable
      data={recurringTransactions}
      paginationLabel="recorrentes"
      emptyMessage="Nenhuma transação recorrente encontrada"
      loading={isLoading}
      pagination={tableOptions.pagination}
      onPaginationChange={onPaginationChange}
      actions={(item) => {
        // Parcelada concluída: transações já materializadas — o back rejeita
        // editar/reativar (409), então nem oferecemos as ações.
        const isCompletedInstallment =
          item.totalInstallments != null && item.executedInstallments >= item.totalInstallments;

        return (
          <div className="flex items-center gap-2">
            {!isCompletedInstallment && (
              <BaseDialog
                title="Editar recorrente"
                description="Editar transação recorrente"
                trigger={<RowActionButton icon={PencilIcon} label="Editar" />}
              >
                <UpsertTransactionRecurringForm recurringTransaction={item} />
              </BaseDialog>
            )}
            {!isCompletedInstallment && (
              <ConfirmActionForm
                variant={!item.isActive ? 'active' : 'default'}
                onConfirm={() =>
                  item.isActive ? deactivate({ id: item.id }) : activate({ id: item.id })
                }
                title={item.isActive ? 'Desativar recorrente' : 'Ativar recorrente'}
                description={
                  item.isActive
                    ? 'Desativar esta transação recorrente? Nenhuma nova execução será gerada.'
                    : 'Ativar esta transação recorrente? Nova execução será gerada.'
                }
                trigger={
                  <RowActionButton
                    icon={item.isActive ? PowerOff : PowerIcon}
                    label={item.isActive ? 'Desativar' : 'Ativar'}
                  />
                }
              />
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
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full',
                isIncome ? 'bg-income/10 text-income-strong' : 'bg-expense/10 text-expense-strong'
              )}
              aria-hidden
            >
              {isIncome ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatFrequency(item.frequency, item.dayOfWeek, item.dayOfMonth)} · Próxima:{' '}
                {item.nextExecution
                  ? FN_UTILS_DATE.formatInBusinessTZ(item.nextExecution, 'dd/MM/yyyy')
                  : '—'}
              </p>
              <Badge variant={item.isActive ? 'default' : 'secondary'} className="mt-1">
                {item.isActive ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
            <span
              className={cn(
                'shrink-0 text-base font-semibold tabular-nums',
                isIncome ? 'text-income-strong' : 'text-expense-strong'
              )}
            >
              <span className="sr-only">{isIncome ? 'Entrada de ' : 'Saída de '}</span>
              {isIncome ? '+' : '−'} {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
            </span>
          </div>
        );
      }}
      columns={[
        {
          header: 'Tipo',
          accessorKey: 'type',
          cell: (value) => (
            <Badge variant={value === 'income' ? 'income' : 'expense'} className="w-24">
              {value === 'income' ? (
                <TrendingUp className="size-4" />
              ) : (
                <TrendingDown className="size-4" />
              )}
              <span className="text-sm font-medium">
                {value === 'income' ? 'Entrada' : 'Saída'}
              </span>
            </Badge>
          ),
        },
        {
          header: 'Título',
          accessorKey: 'title',
          cell: (_, item) => (
            <div className="flex items-center gap-1 text-[15px] font-medium text-foreground">
              <span>{item.title}</span>
              {item.description && (
                <Tooltip>
                  <TooltipTrigger>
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
            <span className="text-[15px] text-muted-foreground">
              {formatFrequency(item.frequency, item.dayOfWeek, item.dayOfMonth)}
            </span>
          ),
        },
        {
          header: 'Parcelas',
          accessorKey: 'executedInstallments',
          cell: (_, item) => (
            <span className="text-[15px] text-muted-foreground">
              {FN_UTILS_NUMBERS.formatInstallments(
                item.executedInstallments,
                item.totalInstallments
              )}
            </span>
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
          header: 'Status',
          accessorKey: 'isActive',
          cell: (value) => (
            <Badge variant={value ? 'default' : 'secondary'}>{value ? 'Ativo' : 'Inativo'}</Badge>
          ),
        },
      ]}
    />
  );
};
