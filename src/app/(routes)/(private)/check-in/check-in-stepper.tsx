import { cn } from '@/lib/utils';
import type { CheckInStepperProps } from '@/types/routes-check-in.type';
import { CHECK_IN_STEPS, STAGE_HINT, STAGE_STEP } from './check-in.constant';

export const CheckInStepper = ({ stage }: CheckInStepperProps) => {
  const current = STAGE_STEP[stage];

  return (
    <div>
      <ol aria-label="Etapas do check-in" className="flex items-center gap-2 md:gap-3">
        {CHECK_IN_STEPS.map((label, index) => {
          const number = index + 1;
          const filled =
            stage === 'done' || number < current || (number === current && stage === 'review');
          const outlined = number === current && !filled;

          return (
            <li
              key={label}
              aria-current={number === current && stage !== 'done' ? 'step' : undefined}
              className="flex flex-1 items-center gap-2.5"
            >
              <span
                className={cn(
                  'flex size-[26px] shrink-0 items-center justify-center rounded-full border text-xs font-semibold md:size-7 md:text-[13px]',
                  filled && 'border-border bg-primary text-primary-foreground',
                  outlined && 'border-primary bg-highlight text-primary-strong',
                  !filled && !outlined && 'border-border text-muted-foreground'
                )}
              >
                {number}
              </span>
              <span
                className={cn(
                  'hidden text-[15px] font-medium md:inline',
                  !filled && !outlined && 'text-muted-foreground'
                )}
              >
                {label}
              </span>
              <span aria-hidden className="h-px flex-1 bg-border" />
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
