'use client';

import { useAccounts } from '@/hooks/use-accounts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { AccountFilterProps } from '@/types/routes-transactions.type';

const ALL = 'all';

export const AccountFilter = ({ value, onChange, className }: AccountFilterProps) => {
  const { options } = useAccounts();
  let selected = ALL;
  if (value != null) selected = value;

  return (
    <Select value={selected} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
      <SelectTrigger className={cn('w-44', className)} aria-label="Filtrar por conta">
        <SelectValue placeholder="Conta" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Todas as contas</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
