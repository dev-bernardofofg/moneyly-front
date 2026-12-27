import { cn } from '@/lib/utils';
import type { IStatusSwitchProps } from '@/types/components-clickable.type';

export const StatusSwitch = ({ checked, label, disabled, onToggle }: IStatusSwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onToggle}
    className={cn(
      'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-border transition-colors',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      checked ? 'bg-primary' : 'bg-muted'
    )}
  >
    <span
      aria-hidden
      className={cn(
        'size-[18px] rounded-full bg-background shadow transition-transform',
        checked ? 'translate-x-[18px]' : 'translate-x-0.5'
      )}
    />
  </button>
);
