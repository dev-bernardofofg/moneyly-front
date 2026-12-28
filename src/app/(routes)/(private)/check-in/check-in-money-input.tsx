'use client';

import { maskMoney } from '@/components/forms/base-input.helpers';
import { Input } from '@/components/ui/input';
import type { ICheckInMoneyInputProps } from '@/types/routes-check-in.type';

export const CheckInMoneyInput = ({
  id,
  labelledBy,
  describedBy,
  value,
  disabled,
  onChange,
}: ICheckInMoneyInputProps) => (
  <div className="relative rounded-[10px] border border-border bg-card pl-8 focus-within:border-primary-strong focus-within:ring-[3px] focus-within:ring-primary-strong/30">
    <span
      aria-hidden
      className="absolute left-3 top-1/2 -translate-y-1/2 font-medium text-muted-foreground"
    >
      R$
    </span>
    <Input
      id={id}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      inputMode="numeric"
      placeholder="0,00"
      disabled={disabled}
      value={value}
      onChange={(event) => onChange(maskMoney(event.target.value))}
      className="h-10 border-none bg-transparent text-foreground shadow-none focus-visible:ring-0"
    />
  </div>
);
