import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { IAccountRowProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';

export const AccountRow = ({
  name,
  amount,
  missingLabel,
  note,
  muted = false,
}: IAccountRowProps) => (
  <li className="flex items-baseline gap-3 py-2 text-[15px]">
    <span className="min-w-0 flex-1 truncate">{name}</span>
    {note && <span className="shrink-0 text-sm text-expense-strong">{note}</span>}
    {amount == null ? (
      <Link
        href={ROUTES.ACCOUNTS}
        className="shrink-0 text-sm font-medium text-primary-strong underline-offset-2 hover:underline"
      >
        {missingLabel}
      </Link>
    ) : (
      <span
        className={cn(
          'shrink-0 tabular-nums',
          muted ? 'text-muted-foreground' : 'font-medium',
          amount < 0 && 'text-expense-strong'
        )}
      >
        {FN_UTILS_NUMBERS.formatCurrency(amount)}
      </span>
    )}
  </li>
);
