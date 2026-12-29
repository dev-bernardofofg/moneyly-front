import { BaseButton } from '@/components/clickable/base-button';
import { SwapFade } from '@/components/motions/swap-fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IActedShift, IDayPanelProps } from '@/types/routes-overtime.type';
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
import { DAY_TITLE_PATTERN, ISO_WEEKDAY_PATTERN, TIME_PATTERN } from './overtime.constant';
import { ShiftActions } from './shift-actions';
import { WEEKDAY_LABELS } from '../dashboard/period-calendar.constant';

export const DayPanel = ({
  swapKey,
  day,
  records,
  companies,
  onRemove,
  onSeeList,
  onHoldDay,
}: IDayPanelProps) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const actedRef = useRef<IActedShift | null>(null);

  // A linha removida ou movida só sai quando a lista recarrega, levando o botão que tinha o foco.
  const restoreFocus = () => {
    const acted = actedRef.current;
    const title = titleRef.current;
    // Título inerte está de saída na troca: quem recebe o foco é o que entra.
    if (!acted || !title || title.closest('[inert]')) return;
    // Mudou o dia mostrado: foi a pessoa que saiu, não o plantão.
    const isSameDay = acted.day === day.day;
    const isStillThere = records.some(
      (record) => record.id === acted.id && recordDay(record) === acted.day
    );
    if (isSameDay && isStillThere) return;

    actedRef.current = null;
    if (isSameDay && document.activeElement === document.body) title.focus();
  };

  useEffect(() => restoreFocus());

  const attachTitle = (title: HTMLHeadingElement | null) => {
    titleRef.current = title;
    restoreFocus();
  };

  const holdShift = (id: string) => {
    actedRef.current = { id, day: day.day };
    onHoldDay();
  };

  const handleRemove = (id: string) => {
    holdShift(id);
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
  const listLink = (
    <button
      type="button"
      onClick={onSeeList}
      className={cn(
        'cursor-pointer rounded-sm py-1 text-xs font-medium text-primary-strong underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
        // Ao lado do título a altura do toque não pode empurrar o cartão para fora do painel.
        isSolo && '-my-1 ml-auto'
      )}
    >
      Ver na lista
    </button>
  );

  return (
    <section
      aria-live="polite"
      className="glass flex h-full min-w-0 flex-col rounded-2xl border p-4"
    >
      <SwapFade swapKey={swapKey} className="flex min-h-0 flex-1 flex-col gap-2">
        <div>
          {/* Um só contêiner: o link não remonta (e não perde o foco) quando sobra um plantão. */}
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2
              ref={attachTitle}
              tabIndex={-1}
              className={cn(
                'rounded-sm text-[17px] leading-tight font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
                !isSolo && 'w-full'
              )}
            >
              {title}
            </h2>
            {shifts.length > 1 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {`${formatHoursShort(day.minutes)} · ${FN_UTILS_NUMBERS.formatCurrency(totalAmount(shifts))}`}
              </span>
            )}
            {shifts.length > 0 && listLink}
          </div>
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

              return (
                // A mesma árvore com um ou vários: mudar de formato não fecha o diálogo aberto.
                <li
                  key={record.id}
                  className={cn(
                    'flex shrink-0 grow items-center rounded-xl border border-border',
                    // Com vários, o vão é do texto: a 1280 px a descrição saía cortada.
                    isSolo ? 'flex-col justify-center gap-1 p-2 text-center' : 'py-2 pr-1 pl-2'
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
                  <ShiftActions
                    record={record}
                    companyName={name}
                    className={cn(isSolo && 'gap-1')}
                    onEdit={holdShift}
                    onRemove={handleRemove}
                  />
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
