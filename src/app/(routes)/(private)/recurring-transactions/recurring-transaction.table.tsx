'use client';

import {
  usePatchRecurringTransactionsIdDeactivate,
  usePatchRecurringTransactionsIdReactivate,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { StatusSwitch } from '@/components/clickable/status-switch';
import { DescriptionPopover } from '@/components/elements/description-popover';
import { BaseTable } from '@/components/tables/base-table';
import { queryClient } from '@/contexts';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { toastError } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { CustomAxiosError } from '@/types/error.type';
import type {
  IRecurringRow,
  IRecurringTransactionTableProps,
} from '@/types/routes-recurring-transactions.type';
import { useState } from 'react';
import { toast } from 'sonner';
import { occurrenceDays } from './recurring-calendar.helpers';
import { RecurringCategoryIcon } from './recurring-category-icon';
import {
  commitmentTotals,
  describeNext,
  describeWhen,
  toRecurringRows,
} from './recurring-commitment.helpers';
import { RecurringRowAmount } from './recurring-row-amount';
import { RecurringRowMenu } from './recurring-row-menu';
import { HIGHLIGHTED_ROW_CLASS, NEXT_WORDS, TABLE_WORDS } from './recurring-transaction.constant';
import { describeInstallment, isCompletedInstallment } from './recurring-transaction.utils';

export const RecurringTransactionTable = ({
  recurringTransactions,
  names,
  isLoading,
  selectedDay,
  onHighlight,
  onRemoved,
  tableOptions,
  onPaginationChange,
}: IRecurringTransactionTableProps) => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const invalidate = () =>
    recurringDataQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));

  const { mutate: deactivate } = usePatchRecurringTransactionsIdDeactivate({
    mutation: {
      onSuccess: () => {
        toast.success('Transação recorrente desativada');
        invalidate();
      },
      onError: (error: CustomAxiosError) => {
        toastError(getErrorMessage(error));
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
        toastError(getErrorMessage(error));
      },
    },
  });

  const rows = toRecurringRows(recurringTransactions, names);
  const totals = commitmentTotals(rows);

  const nextOf = (row: IRecurringRow) => {
    if (isCompletedInstallment(row.source)) return TABLE_WORDS.finished;
    return describeNext(row, today);
  };

  const highlightClass = (row: IRecurringRow) => {
    if (!selectedDay || !row.isActive) return undefined;
    if (occurrenceDays(row, selectedDay, selectedDay).length === 0) return undefined;
    return HIGHLIGHTED_ROW_CLASS;
  };

  const statusSwitch = ({ id, title, isActive, source }: IRecurringRow) => (
    <StatusSwitch
      checked={isActive}
      label={`${isActive ? 'Desativar' : 'Ativar'} ${title}`}
      disabled={isCompletedInstallment(source)}
      onToggle={() => (isActive ? deactivate({ id }) : activate({ id }))}
    />
  );

  // No cartão não há a coluna "Quando": o que ela diz vai para baixo do nome.
  const cardLine = (row: IRecurringRow) => {
    const words = [];
    if (row.accountName) words.push(row.accountName);
    words.push(describeWhen(row).toLowerCase());
    const installment = describeInstallment(row.source);
    if (installment) words.push(installment);
    if (isCompletedInstallment(row.source)) words.push(TABLE_WORDS.finished);
    else if (!row.isActive) words.push(NEXT_WORDS.paused);
    return words.join(' · ');
  };

  return (
    <BaseTable<IRecurringRow>
      data={rows}
      keyExtractor={(row) => row.id}
      rowClassName={highlightClass}
      onRowHighlight={(row) => onHighlight?.(row ? row.id : null)}
      groupHeader={(row, previous) => {
        if (previous && previous.type === row.type) return null;
        const isIncome = row.type === 'income';
        return (
          <span className="flex items-center justify-between gap-3 text-[13px]">
            <span
              className={cn(
                'font-semibold',
                isIncome ? 'text-income-strong' : 'text-expense-strong'
              )}
            >
              {isIncome ? TABLE_WORDS.income : TABLE_WORDS.expense}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {FN_UTILS_NUMBERS.formatCurrency(isIncome ? totals.income : totals.expense)}{' '}
              {TABLE_WORDS.perMonth}
            </span>
          </span>
        );
      }}
      paginationLabel="recorrentes"
      emptyMessage="Nenhuma transação recorrente encontrada"
      loading={isLoading}
      pagination={tableOptions.pagination}
      onPaginationChange={onPaginationChange}
      mobileCard={(row) => {
        const { description } = row.source;
        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <RecurringCategoryIcon categoryName={row.categoryName} />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'line-clamp-2 break-words font-medium leading-snug',
                    !row.isActive && 'text-muted-foreground'
                  )}
                >
                  {row.title}
                </p>
                <p className="text-xs text-muted-foreground">{cardLine(row)}</p>
                {/* Pausada e concluída já estão escritas na linha de cima. */}
                {row.isActive && !isCompletedInstallment(row.source) && (
                  <p className="text-xs text-muted-foreground">{describeNext(row, today)}</p>
                )}
              </div>
              {/* Valor em cima dos controles: lado a lado, o nome some em 390 px. */}
              <div className="flex shrink-0 flex-col items-end">
                <RecurringRowAmount item={row.source} />
                <div className="flex items-center gap-1">
                  {statusSwitch(row)}
                  <RecurringRowMenu item={row.source} onRemoved={onRemoved} />
                </div>
              </div>
            </div>
            {description && (
              <p className="line-clamp-2 break-words text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        );
      }}
      columns={[
        {
          header: TABLE_WORDS.item,
          accessorKey: 'title',
          // w-full com max-w-0: a coluna fica com a sobra, e o nome longo corta.
          className: 'w-full max-w-0',
          cell: (_, row) => {
            const installment = describeInstallment(row.source);
            return (
              <div className="flex items-center gap-3">
                <RecurringCategoryIcon categoryName={row.categoryName} />
                <div className="min-w-0">
                  <div
                    className={cn(
                      'flex items-center gap-1 text-[15px] font-medium',
                      row.isActive ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {/* A célula é nowrap: sem whitespace-normal o nome não quebra. */}
                    <span className="line-clamp-2 whitespace-normal break-words" title={row.title}>
                      {row.title}
                    </span>
                    {row.source.description && <DescriptionPopover text={row.source.description} />}
                  </div>
                  <span className="block truncate text-xs text-muted-foreground">
                    {row.accountName}
                  </span>
                  {installment && (
                    <span className="block text-xs text-muted-foreground">{installment}</span>
                  )}
                </div>
              </div>
            );
          },
        },
        {
          header: TABLE_WORDS.when,
          accessorKey: 'nextDay',
          className: 'px-2',
          cell: (_, row) => (
            <div className="text-[13px]">
              <span className="block">{describeWhen(row)}</span>
              <span className="block text-xs text-muted-foreground">{nextOf(row)}</span>
            </div>
          ),
        },
        {
          header: TABLE_WORDS.amount,
          accessorKey: 'amount',
          className: 'px-2 text-right',
          cell: (_, row) => <RecurringRowAmount item={row.source} />,
        },
        {
          header: TABLE_WORDS.active,
          accessorKey: 'isActive',
          className: 'px-2',
          cell: (_, row) => statusSwitch(row),
        },
        {
          header: TABLE_WORDS.actions,
          accessorKey: 'id',
          className: 'w-14 pl-2 pr-3 last:pr-3',
          cell: (_, row) => <RecurringRowMenu item={row.source} onRemoved={onRemoved} />,
        },
      ]}
    />
  );
};
