import { cn } from '@/lib/utils';
import type { ICheckInChoiceProps } from '@/types/routes-check-in.type';
import { useId } from 'react';

// Radio nativo, transparente sobre o rótulo: setas e "nenhum marcado" vêm do navegador.
export const CheckInChoice = ({
  title,
  options,
  value,
  disabled,
  onChange,
}: ICheckInChoiceProps) => {
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label={`Como tratar ${title}`}
      className="flex w-full gap-1.5 md:w-auto"
    >
      {options.map(({ mode, label }) => (
        <label
          key={mode}
          className={cn(
            'relative flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-input px-3 text-[13px] font-medium transition-colors hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background has-disabled:opacity-40 motion-reduce:transition-none md:h-8 md:flex-none',
            value === mode &&
              'border-primary bg-primary font-semibold text-primary-foreground hover:bg-primary'
          )}
        >
          <input
            type="radio"
            name={name}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0 disabled:cursor-default"
            checked={value === mode}
            disabled={disabled}
            onChange={() => onChange(mode)}
          />
          {label}
        </label>
      ))}
    </div>
  );
};
