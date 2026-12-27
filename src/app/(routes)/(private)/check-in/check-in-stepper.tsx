import { cn } from '@/lib/utils';
import type { ICheckInStepperProps } from '@/types/routes-check-in.type';
import { Check } from 'lucide-react';
import { CHECK_IN_STEPS, STAGE_HINT, STAGE_STEP } from './check-in.constant';

export const CheckInStepper = ({ stage }: ICheckInStepperProps) => {
  const current = STAGE_STEP[stage];
  const lastIndex = CHECK_IN_STEPS.length - 1;

  return (
    <div>
      <ol aria-label="Etapas do check-in" className="flex items-center">
        {CHECK_IN_STEPS.map((label, index) => {
          const number = index + 1;
          const done = stage === 'done' || number < current;
          const active = number === current && !done;
          const isLast = index === lastIndex;

          return (
            <li
              key={label}
              aria-current={active ? 'step' : undefined}
              className={cn('flex items-center gap-3', !isLast && 'flex-1')}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums',
                  done && 'border-primary bg-primary text-primary-foreground',
                  active && 'border-primary bg-highlight text-primary-strong',
                  !done && !active && 'border-border text-muted-foreground'
                )}
              >
                {done ? <Check className="size-4" aria-hidden /> : number}
              </span>
              <span
                className={cn(
                  'hidden text-sm font-medium md:inline',
                  !done && !active && 'text-muted-foreground'
                )}
              >
                {label}
              </span>
              {!isLast && (
                <span
                  aria-hidden
                  className={cn('mr-3 h-px flex-1', done ? 'bg-primary' : 'bg-border')}
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[13px] text-muted-foreground md:hidden">
        Passo {current} de {CHECK_IN_STEPS.length} · {STAGE_HINT[stage]}
      </p>
    </div>
  );
};
