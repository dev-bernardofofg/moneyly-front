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
import type { IAccountFilterProps } from '@/types/routes-transactions.type';
import { REMOVED_ACCOUNT_LABEL, UNKNOWN_ACCOUNT_LABEL } from './transaction.constant';

const ALL = 'all';

export const AccountFilter = ({ value, onChange, className }: IAccountFilterProps) => {
  const { options, isLoading, isError, isUnanswered } = useAccounts();
  let selected = ALL;
  if (value != null) selected = value;
  // Sem a lista não dá para saber se a conta foi removida; com erro no refetch, a anterior vale.
  const isLoaded = !isLoading && !isUnanswered && !(isError && options.length === 0);
  const isMissing = value != null && !options.some((option) => option.value === value);
  let missingLabel: string = UNKNOWN_ACCOUNT_LABEL;
  if (isLoaded) missingLabel = REMOVED_ACCOUNT_LABEL;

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
        {isMissing && <SelectItem value={selected}>{missingLabel}</SelectItem>}
      </SelectContent>
    </Select>
  );
};
