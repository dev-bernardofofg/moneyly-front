import { Progress } from '@/components/ui/progress';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ITrackProps } from '@/types/routes-card-bills.type';
import { PER_MONTH_SUFFIX, REMAINING_LABEL, TRACK_SLOT_CLASS } from './card-bills.constant';
import { trackLabel, trackSlots } from './card-bills.helpers';

export const InstallmentTrack = ({ track }: ITrackProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const label = trackLabel(track);
  const slots = trackSlots(track);
  const donePct = Math.round((track.done / track.count) * 100);

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 border-b py-2.5 text-sm last:border-b-0 tablet:grid-cols-[1.1fr_1.8fr_100px]">
      <div className="min-w-0">
        <p className="truncate">{track.title}</p>
        <p className="text-xs text-muted-foreground">
          {money(track.amount)} {PER_MONTH_SUFFIX}
        </p>
      </div>
      <div className="col-span-2 row-start-2 min-w-0 tablet:col-span-1 tablet:col-start-2 tablet:row-start-1">
        {slots.length > 0 ? (
          <div aria-hidden="true" className="flex gap-1">
            {slots.map(({ installment, state }) => (
              <span
                key={installment}
                data-slot="installment"
                data-state={state}
                className={cn('h-3 flex-1 rounded-sm', TRACK_SLOT_CLASS[state])}
              />
            ))}
          </div>
        ) : (
          // O Progress não repassa `value` ao Radix: sem os atributos o leitor não sabe o quanto.
          <Progress
            aria-label={track.title}
            aria-valuenow={donePct}
            aria-valuetext={label}
            value={donePct}
            className="h-3 bg-foreground/10 *:bg-primary-strong"
          />
        )}
        <p className="mt-1 text-xs text-muted-foreground">{label}</p>
      </div>
      <p className="col-start-2 row-start-1 text-right tablet:col-start-3">
        <span className="block font-semibold tabular-nums">{money(track.remaining)}</span>
        <span className="block text-xs text-muted-foreground">{REMAINING_LABEL}</span>
      </p>
    </li>
  );
};
