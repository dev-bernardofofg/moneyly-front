import { cn } from '@/lib/utils';
import type { CheckInCheck, CheckInResultListProps } from '@/types/routes-check-in.type';

export const CheckInResultList = <T extends CheckInCheck>({
  label,
  checks,
  describeCheck,
}: CheckInResultListProps<T>) => {
  if (checks.length === 0) return null;

  return (
    <ul className="space-y-1 text-sm" aria-label={label}>
      {checks.map((check) => (
        <li
          key={check.accountId}
          role={check.error ? 'alert' : undefined}
          className={cn(check.error ? 'text-expense-strong' : 'text-muted-foreground')}
        >
          {describeCheck(check)}
        </li>
      ))}
    </ul>
  );
};
