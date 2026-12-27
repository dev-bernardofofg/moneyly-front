import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IBillPartProps } from '@/types/routes-card-bills.type';
import { BREAKDOWN_TONES } from './card-bills.constant';
import { billBreakdown } from './card-bills.helpers';

export const BillCategories = ({ bill }: IBillPartProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const parts = billBreakdown(bill);

  return (
    <div className="w-full">
      {bill.total > 0 && (
        <div data-slot="breakdown-bar" aria-hidden="true" className="mb-1 flex h-2.5 gap-0.5">
          {parts.map(
            (part) =>
              part.tone !== null && (
                <span
                  key={part.key}
                  className={cn('rounded-sm', BREAKDOWN_TONES[part.tone])}
                  style={{ flexGrow: part.amount }}
                />
              )
          )}
        </div>
      )}
      <ul>
        {parts.map((part) => (
          <li key={part.key} className="flex justify-between gap-3 py-1 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 shrink-0 rounded-sm',
                  part.tone !== null && BREAKDOWN_TONES[part.tone]
                )}
              />
              <span className="truncate">{part.name}</span>
            </span>
            <span className="shrink-0 tabular-nums">{money(part.amount)}</span>
          </li>
        ))}
      </ul>
      {bill.installments > 0 && (
        <p className="text-xs text-muted-foreground">{money(bill.installments)} são parcelas</p>
      )}
    </div>
  );
};
