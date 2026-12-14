'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { queryClient } from '@/contexts';
import { getErrorMessage } from '@/lib/errors';
import { CustomAxiosError } from '@/types/error.type';
import { FN_UTILS_DATE } from '@/lib/date';
import { PencilIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import type { OvertimeTableProps } from '@/types/routes-overtime.type';
import { formatHoursLong } from './overtime-report.helpers';
import {
  getGetOvertimeQueryKey,
  getGetOvertimeSummaryQueryKey,
  useDeleteOvertimeId,
} from '@/api/generated/hooks/overtime/overtime';

const formatTime = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, 'HH:mm');
const formatDateShort = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, 'dd/MM');
const formatDate = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, 'dd/MM/yyyy');

const formatHours = (hours: string) => {
  const n = parseFloat(hours);
  const h = Math.floor(n);
  const min = Math.round((n - h) * 60);
  return min > 0 ? `${h}h ${min}min` : `${h}h`;
};

export const OvertimeTable = ({
  records,
  isLoading,
  tableOptions,
  onPaginationChange,
  totals,
}: OvertimeTableProps) => {
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetOvertimeQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetOvertimeSummaryQueryKey() });
    // O próximo pagamento do Saldo Livre soma as horas do mês anterior.
    freeBalanceQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
  };

  const { mutate: remove } = useDeleteOvertimeId({
    mutation: {
      onSuccess: () => {
        toast.success('Hora extra removida');
        invalidate();
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  return (
    <BaseTable
      data={records}
      footer={
        totals
          ? {
              company: 'Total do mês',
              hoursWorked: formatHoursLong(totals.hours),
              amount: FN_UTILS_NUMBERS.formatCurrency(totals.amount),
            }
          : undefined
      }
      paginationLabel="registros"
      emptyMessage="Nenhuma hora extra registrada"
      loading={isLoading}
      pagination={tableOptions?.pagination}
      onPaginationChange={onPaginationChange}
      keyExtractor={(item) => item.id}
      actions={(item) => (
        <div className="flex items-center gap-2">
          <BaseDialog
            title="Editar hora extra"
            description="Editar registro de hora extra"
            trigger={<RowActionButton icon={PencilIcon} label="Editar" />}
          >
            <UpsertOvertimeForm overtimeRecord={item} />
          </BaseDialog>
          <ConfirmActionForm
            onConfirm={() => remove({ id: item.id })}
            title="Remover hora extra"
            description="Tem certeza que deseja remover este registro de hora extra?"
            trigger={<RowActionButton icon={Trash2} label="Remover" destructive />}
          />
        </div>
      )}
      mobileFooter={
        totals && (
          <div className="mt-2 flex items-center justify-between rounded-xl border border-border bg-highlight px-4 py-3 text-sm font-semibold md:hidden">
            <span>Total do mês</span>
            <span className="flex items-center gap-4 tabular-nums">
              <span>{formatHoursLong(totals.hours)}</span>
              <span>{FN_UTILS_NUMBERS.formatCurrency(totals.amount)}</span>
            </span>
          </div>
        )
      }
      mobileCard={(item) => (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 break-words font-medium leading-snug">{item.company.name}</p>
            {item.description && (
              <p className="truncate text-xs text-muted-foreground">{item.description}</p>
            )}
            <p className="mt-1 flex gap-3 text-xs text-muted-foreground">
              <span>{formatDateShort(item.startTime)}</span>
              <span>
                {formatTime(item.startTime)} → {formatTime(item.endTime)}
              </span>
              <span>{formatHours(item.hoursWorked)}</span>
            </p>
          </div>
          <span className="shrink-0 text-[15px] font-semibold tabular-nums">
            {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
          </span>
        </div>
      )}
      columns={[
        {
          header: 'Empresa',
          accessorKey: 'company',
          cell: (_, item) => (
            <div className="min-w-0">
              <p className="text-[15px] font-medium text-foreground">{item.company.name}</p>
              {item.description && (
                <p className="max-w-64 truncate text-[13px] text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
          ),
        },
        {
          header: 'Data',
          accessorKey: 'startTime',
          cell: (_, item) => (
            <span className="text-[15px] text-muted-foreground">{formatDate(item.startTime)}</span>
          ),
        },
        {
          header: 'Horário',
          accessorKey: 'endTime',
          cell: (_, item) => (
            <span className="text-[15px] text-muted-foreground">
              {formatTime(item.startTime)} → {formatTime(item.endTime)}
            </span>
          ),
        },
        {
          header: 'Horas',
          accessorKey: 'hoursWorked',
          cell: (_, item) => (
            <span className="text-[15px] text-muted-foreground">
              {formatHours(item.hoursWorked)}
            </span>
          ),
        },
        {
          header: 'Valor',
          accessorKey: 'amount',
          className: 'text-right',
          cell: (_, item) => (
            <span className="text-[15px] font-semibold tabular-nums text-foreground">
              {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
            </span>
          ),
        },
      ]}
    />
  );
};
