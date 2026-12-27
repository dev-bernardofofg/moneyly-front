import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IInstallmentRowsProps } from '@/types/routes-card-bills.type';

export const InstallmentRows = ({ rows }: IInstallmentRowsProps) => (
  <>
    {rows.map((row) => (
      <li key={row.key} className="flex justify-between gap-3 py-1 text-sm">
        <span className="flex min-w-0 items-baseline gap-1">
          <span className="truncate">{row.title}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{row.position}</span>
        </span>
        <span className="shrink-0 tabular-nums">{FN_UTILS_NUMBERS.formatCurrency(row.amount)}</span>
      </li>
    ))}
  </>
);
