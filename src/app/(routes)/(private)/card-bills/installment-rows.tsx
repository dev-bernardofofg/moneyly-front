import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IInstallmentRowsProps } from '@/types/routes-card-bills.type';

export const InstallmentRows = ({ rows }: IInstallmentRowsProps) => (
  <>
    {rows.map((row) => (
      <li key={row.key} className="flex justify-between gap-3 py-1 text-sm">
        <span className="min-w-0 truncate">
          {row.title} <span className="text-xs text-muted-foreground">{row.position}</span>
        </span>
        <span className="shrink-0 tabular-nums">{FN_UTILS_NUMBERS.formatCurrency(row.amount)}</span>
      </li>
    ))}
  </>
);
