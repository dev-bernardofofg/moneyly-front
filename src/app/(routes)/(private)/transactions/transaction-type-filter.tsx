'use client';

import { cn } from '@/lib/utils';
import type { ITransactionTypeFilterProps } from '@/types/routes-transactions.type';

const OPTIONS = [
  { value: undefined, label: 'Todos' },
  { value: 'income', label: 'Entradas' },
  { value: 'expense', label: 'Saídas' },
] as const;

export const TransactionTypeFilter = ({ value, onChange }: ITransactionTypeFilterProps) => (
  <div
    role="radiogroup"
    aria-label="Filtrar por tipo"
    className="flex gap-1 rounded-xl border border-border bg-card p-1"
  >
    {OPTIONS.map((option) => (
      <button
        key={option.label}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          'h-8 flex-1 rounded-[9px] tablet:flex-none px-4 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
          option.value === value
            ? 'bg-primary text-primary-foreground'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);
