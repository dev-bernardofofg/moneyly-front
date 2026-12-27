import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IBillInstallmentsProps } from '@/types/routes-card-bills.type';
import { BREAKDOWN_TONES } from './card-bills.constant';
import { billBreakdown, installmentsOf, sumOf } from './card-bills.helpers';
import { InstallmentRows } from './installment-rows';

export const BillCategories = ({ bill, items }: IBillInstallmentsProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const parts = billBreakdown(bill);
  const rows = installmentsOf(items, bill.dueDate);
  // A API limita `installments` ao total da fatura: com a lista, vale a soma das linhas.
  let inInstallments = bill.installments;
  if (rows.length > 0) inInstallments = sumOf(rows);
  const installmentsNote = `${money(inInstallments)} são parcelas`;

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
      {bill.installments > 0 && rows.length === 0 && (
        <p className="text-xs text-muted-foreground">{installmentsNote}</p>
      )}
      {bill.installments > 0 && rows.length > 0 && (
        <details>
          <summary className="cursor-pointer rounded-sm py-3 text-xs text-muted-foreground tablet:py-1 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid">
            {installmentsNote}
          </summary>
          <ul className="mt-1">
            <InstallmentRows rows={rows} />
          </ul>
        </details>
      )}
    </div>
  );
};
