import { cn } from '@/lib/utils';
import type { ICheckInTimelineProps } from '@/types/routes-check-in.type';
import { CheckInTimelineRow } from './check-in-timeline-row';
import { TICK_NARROW_MAX_LEFT, TIMELINE_GRID_CLASS } from './check-in-timeline.constant';

export const CheckInTimeline = ({
  rows,
  ticks,
  title,
  titleRef,
  action,
  children,
  ...menu
}: ICheckInTimelineProps) => (
  <section className="rounded-2xl border glass p-5">
    <div className="flex min-h-9 items-center justify-between gap-3">
      <h2 ref={titleRef} tabIndex={-1} className="text-[17px] font-semibold outline-hidden">
        {title}
      </h2>
      {action}
    </div>

    <div aria-hidden className={cn('mt-1 grid h-5 text-[11px]', TIMELINE_GRID_CLASS)}>
      <div className="relative text-muted-foreground md:col-start-2">
        {ticks.map(({ day, label, left }) => (
          <span
            key={day}
            className={cn(
              'absolute -translate-x-1/2 whitespace-nowrap',
              left > TICK_NARROW_MAX_LEFT && 'max-xl:hidden'
            )}
            style={{ left: `${left}%` }}
          >
            {label}
          </span>
        ))}
        <span className="absolute right-0 font-semibold text-primary-strong">hoje</span>
      </div>
    </div>

    <ul aria-label="Contas">
      {rows.map((row) => (
        <CheckInTimelineRow key={row.accountId} row={row} {...menu} />
      ))}
    </ul>

    {children && <div className="mt-3 empty:hidden">{children}</div>}
  </section>
);
