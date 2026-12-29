import { BaseButton } from '@/components/clickable/base-button';
import { RowActionButton } from '@/components/clickable/row-action-button';
import { SwapFade } from '@/components/motions/swap-fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IDayPanelProps } from '@/types/routes-overtime.type';
import { PencilIcon, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  capitalizeFirst,
  companyLabel,
  formatDayName,
  formatHoursShort,
  isRemovedCompany,
  recordDay,
  recordMinutes,
  totalAmount,
} from './overtime.helpers';
import {
  DAY_TITLE_PATTERN,
  ISO_WEEKDAY_PATTERN,
  SHORT_DATE_PATTERN,
  TIME_PATTERN,
} from './overtime.constant';
import { WEEKDAY_LABELS } from '../dashboard/period-calendar.constant';

export const DayPanel = ({
  swapKey,
  day,
  records,
  companies,
  onRemove,
  onSeeList,
}: IDayPanelProps) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const removedIdRef = useRef<string | null>(null);

  // A linha removida só sai quando a lista recarrega, levando junto o botão que tinha o foco.
  const restoreFocus = () => {
    const removedId = removedIdRef.current;
    const title = titleRef.current;
    // Título inerte está de saída na troca: quem recebe o foco é o que entra.
    if (!removedId || !title || title.closest('[inert]')) return;
    if (records.some((record) => record.id === removedId)) return;

    removedIdRef.current = null;
    if (document.activeElement === document.body) title.focus();
  };

  useEffect(() => restoreFocus());

  const attachTitle = (title: HTMLHeadingElement | null) => {
    titleRef.current = title;
    restoreFocus();
  };

  const handleRemove = (id: string) => {
    removedIdRef.current = id;
    onRemove(id);
  };

  const shifts = records
    .filter((record) => recordDay(record) === day.day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const isSolo = shifts.length === 1;
  const time = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, TIME_PATTERN);
  let emptyText = 'Sem plantão neste dia';
  if (day.isFuture) emptyText = 'Dia ainda não chegou';
  // O "EEE" do ptBR devolve "terça": a abreviação é a mesma do calendário.
  const isoWeekday = Number(FN_UTILS_DATE.formatDay(day.day, ISO_WEEKDAY_PATTERN));
  const weekday = WEEKDAY_LABELS[isoWeekday - 1];
  const title = capitalizeFirst(`${weekday}, ${formatDayName(day.day, DAY_TITLE_PATTERN)}`);

  return (
    <section
      aria-live="polite"
      className="glass flex h-full min-w-0 flex-col rounded-2xl border p-4"
    >
      <SwapFade swapKey={swapKey} className="flex min-h-0 flex-1 flex-col gap-2">
        <div>
          <h2
            ref={attachTitle}
            tabIndex={-1}
            className="rounded-sm text-[17px] leading-tight font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            {title}
          </h2>
          {shifts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
              {shifts.length > 1 && (
                <span>
                  {`${formatHoursShort(day.minutes)} · ${FN_UTILS_NUMBERS.formatCurrency(totalAmount(shifts))}`}
                </span>
              )}
              <button
                type="button"
                onClick={onSeeList}
                className="cursor-pointer rounded-sm py-1 font-medium text-primary-strong underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
              >
                Ver na lista
              </button>
            </div>
          )}
        </div>

        {shifts.length === 0 ? (
          <div className="flex min-h-20 flex-1 items-center justify-center rounded-xl border border-dashed border-border p-3 text-center">
            <p className="text-sm text-muted-foreground">{emptyText}</p>
          </div>
        ) : (
          <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
            {shifts.map((record) => {
              const name = companyLabel(
                record.company.name,
                isRemovedCompany(record.companyId, companies)
              );
              let detail = name;
              if (record.description) detail = record.description;
              const date = FN_UTILS_DATE.formatDay(day.day, SHORT_DATE_PATTERN);
              const shiftName = `plantão de ${date}, ${time(record.startTime)}, ${name}`;

              return (
                // A mesma árvore com um ou vários: mudar de formato não fecha o diálogo aberto.
                <li
                  key={record.id}
                  className={cn(
                    'flex shrink-0 grow items-center gap-1 rounded-xl border border-border p-2 pl-3',
                    isSolo && 'flex-col justify-center text-center'
                  )}
                >
                  <div className={cn('min-w-0', isSolo ? 'max-w-full' : 'flex-1')}>
                    <p
                      className={cn(
                        'font-semibold whitespace-nowrap tabular-nums',
                        isSolo ? 'text-[28px] leading-tight' : 'text-base'
                      )}
                    >
                      {`${time(record.startTime)} → ${time(record.endTime)}`}
                    </p>
                    {isSolo && (
                      <p className="text-[19px] font-semibold text-foreground tabular-nums">
                        {FN_UTILS_NUMBERS.formatCurrency(record.amount)}
                      </p>
                    )}
                    <p className="truncate text-xs text-muted-foreground">
                      {`${formatHoursShort(recordMinutes(record))} · ${detail}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <BaseDialog
                      title="Editar hora extra"
                      description="Editar registro de hora extra"
                      trigger={
                        <RowActionButton
                          icon={PencilIcon}
                          label="Editar"
                          accessibleName={`Editar ${shiftName}`}
                        />
                      }
                    >
                      <UpsertOvertimeForm overtimeRecord={record} />
                    </BaseDialog>
                    <ConfirmActionForm
                      onConfirm={() => handleRemove(record.id)}
                      title="Remover hora extra"
                      description="Tem certeza que deseja remover este registro de hora extra?"
                      trigger={
                        <RowActionButton
                          icon={Trash2}
                          label="Remover"
                          accessibleName={`Remover ${shiftName}`}
                          destructive
                        />
                      }
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!day.isFuture && (
          <BaseDialog
            title="Nova hora extra"
            description="Registre uma nova hora extra"
            trigger={
              <BaseButton variant="outline" clickAction="create" className="h-11 md:h-9">
                Registrar neste dia
              </BaseButton>
            }
          >
            <UpsertOvertimeForm defaultDate={day.day} />
          </BaseDialog>
        )}
      </SwapFade>
    </section>
  );
};
