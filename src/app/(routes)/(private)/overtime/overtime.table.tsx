'use client';

import { BaseTable } from '@/components/tables/base-table';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IOvertimeTableProps } from '@/types/routes-overtime.type';
import { useEffect, useRef } from 'react';
import { formatHoursLong } from './overtime-report.helpers';
import {
  companyLabel,
  formatHoursShort,
  isRemovedCompany,
  recordDay,
  recordMinutes,
} from './overtime.helpers';
import {
  FULL_DATE_PATTERN,
  MINUTES_PER_HOUR,
  PICKED_ROWS_CLASS,
  SHORT_DATE_PATTERN,
  TIME_PATTERN,
} from './overtime.constant';
import { ShiftActions } from './shift-actions';

export const OvertimeTable = ({
  records,
  totals,
  totalLabel,
  companies,
  pickedDay,
  emptyState,
  onRemove,
  onRowRemoved,
  tableOptions,
  onPaginationChange,
}: IOvertimeTableProps) => {
  const time = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, TIME_PATTERN);
  const shortDate = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, SHORT_DATE_PATTERN);
  const hours = formatHoursLong(totals.hours);
  const amount = FN_UTILS_NUMBERS.formatCurrency(totals.amount);
  const removedIdRef = useRef<string | null>(null);

  // A linha só sai quando a lista recarrega, levando o botão que tinha o foco.
  useEffect(() => {
    const removedId = removedIdRef.current;
    if (!removedId || records.some((record) => record.id === removedId)) return;

    removedIdRef.current = null;
    // A linha da tabela ainda anima a saída: o foco pode estar nela, e não no body.
    const focused = document.activeElement;
    if (focused === document.body || focused?.closest(`[data-shift="${removedId}"]`)) {
      onRowRemoved();
    }
  });

  const handleRemove = (id: string) => {
    removedIdRef.current = id;
    onRemove(id);
  };

  return (
    <div className={PICKED_ROWS_CLASS}>
      <BaseTable
        data={records}
        footer={{ company: totalLabel, hoursWorked: hours, amount }}
        paginationLabel="registros"
        emptyState={emptyState}
        pagination={tableOptions.pagination}
        onPaginationChange={onPaginationChange}
        keyExtractor={(item) => item.id}
        actions={(item) => (
          <ShiftActions
            record={item}
            companyName={companyLabel(
              item.company.name,
              isRemovedCompany(item.companyId, companies)
            )}
            className="gap-2"
            onRemove={handleRemove}
          />
        )}
        mobileFooter={
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border bg-highlight px-4 py-3 text-sm font-semibold md:hidden">
            <span className="min-w-0">{totalLabel}</span>
            <span className="flex shrink-0 gap-4 tabular-nums">
              <span>{formatHoursShort(Math.round(totals.hours * MINUTES_PER_HOUR))}</span>
              <span>{amount}</span>
            </span>
          </div>
        }
        mobileCard={(item) => {
          const isPicked = recordDay(item) === pickedDay;

          return (
            <div className="flex items-start gap-3" data-picked={isPicked || undefined}>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 leading-snug font-medium break-words">
                  {companyLabel(item.company.name, isRemovedCompany(item.companyId, companies))}
                </p>
                {item.description && (
                  <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                )}
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>{shortDate(item.startTime)}</span>
                  <span>
                    {time(item.startTime)} → {time(item.endTime)}
                  </span>
                  <span>{formatHoursShort(recordMinutes(item))}</span>
                </p>
                {isPicked && <span className="sr-only">dia escolhido</span>}
              </div>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
              </span>
            </div>
          );
        }}
        columns={[
          {
            header: 'Empresa',
            accessorKey: 'company',
            cell: (_, item) => (
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-foreground">
                  {companyLabel(item.company.name, isRemovedCompany(item.companyId, companies))}
                </p>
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
            cell: (_, item) => {
              const isPicked = recordDay(item) === pickedDay;

              return (
                <span
                  data-picked={isPicked || undefined}
                  className="text-[15px] text-muted-foreground"
                >
                  {FN_UTILS_DATE.formatDay(recordDay(item), FULL_DATE_PATTERN)}
                  {isPicked && <span className="sr-only">dia escolhido</span>}
                </span>
              );
            },
          },
          {
            header: 'Horário',
            accessorKey: 'endTime',
            cell: (_, item) => (
              <span className="text-[15px] text-muted-foreground">
                {time(item.startTime)} → {time(item.endTime)}
              </span>
            ),
          },
          {
            header: 'Horas',
            accessorKey: 'hoursWorked',
            cell: (_, item) => (
              <span className="text-[15px] text-muted-foreground">
                {formatHoursLong(Number(item.hoursWorked))}
              </span>
            ),
          },
          {
            header: 'Valor',
            accessorKey: 'amount',
            className: 'text-right',
            cell: (_, item) => (
              <span className="text-[15px] font-semibold text-foreground tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
};
