import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { BillRowProps } from '@/types/routes-dashboard.type';
import { ChevronDown } from 'lucide-react';
import { BillPaymentStatus } from './bill-payment-status';
import { billItems, describeDue } from './card-bills.helpers';
import { LastPaidBill } from './last-paid-bill';

export const BillRow = ({ bill }: BillRowProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const items = billItems(bill);

  return (
    <li>
      <details className="group">
        <summary className="-mx-2 flex cursor-pointer list-none items-center gap-3 rounded-lg px-2 py-2.5 text-[15px] transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span className="w-12 shrink-0 text-sm tabular-nums text-muted-foreground">
            <span className="sr-only">Vence </span>
            <span>{describeDue(bill)}</span>
          </span>
          <span className="min-w-0 flex-1 truncate">{bill.name}</span>
          {bill.payment && (
            <span className="shrink-0 text-sm text-income-strong">
              {bill.payment.source === 'import' ? 'Paga (extrato)' : 'Paga'}
            </span>
          )}
          <span className="shrink-0 font-medium tabular-nums">{money(bill.total)}</span>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="space-y-3 pb-4 pl-[60px] pr-7 pt-1 text-sm text-muted-foreground">
          {items.length === 0 ? (
            <p>Nenhuma compra nesta fatura.</p>
          ) : (
            <dl className="space-y-1">
              {items.map((item) => (
                <div key={item.key} className="flex items-baseline justify-between gap-3">
                  <dt className="min-w-0 truncate">{item.name}</dt>
                  <dd className="shrink-0 tabular-nums text-foreground">{money(item.amount)}</dd>
                </div>
              ))}
            </dl>
          )}
          {bill.projected > 0 && <p>inclui {money(bill.projected)} em parcelas previstas</p>}
          {bill.limit && (
            <p>
              Limite disponível: {money(bill.limit.available)} de {money(bill.limit.total)}
            </p>
          )}
          <BillPaymentStatus bill={bill} />
          {bill.lastPaid && (
            <LastPaidBill accountId={bill.accountId} name={bill.name} lastPaid={bill.lastPaid} />
          )}
        </div>
      </details>
    </li>
  );
};
