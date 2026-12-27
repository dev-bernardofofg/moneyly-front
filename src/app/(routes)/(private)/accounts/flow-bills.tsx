import { useAccounts } from '@/hooks/use-accounts';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IFlowBillsProps } from '@/types/routes-accounts.type';
import Link from 'next/link';
import { PAID_ON_PREFIX, SEE_BILLS_LABEL } from './accounts.constant';
import { UNKNOWN_CARD_LABEL } from './money-flow.constant';
import { billHref, dayMonth } from './money-flow-panel.helpers';

export const FlowBills = ({ payments }: IFlowBillsProps) => {
  const { accounts } = useAccounts();

  return (
    <ul className="max-h-80 divide-y overflow-y-auto">
      {payments.map((payment, index) => {
        const href = billHref(accounts, payment);
        const paidOn = `${PAID_ON_PREFIX} ${dayMonth(payment.date)}`;
        let name = UNKNOWN_CARD_LABEL;
        if (payment.cardName) name = payment.cardName;
        let linkName: string | undefined;
        if (payments.length > 1) {
          linkName = `${SEE_BILLS_LABEL}, ${name}, ${paidOn}`;
        }
        return (
          <li key={`${payment.date}-${payment.accountId}-${index}`} className="py-2 text-sm">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{name}</p>
                <p className="text-xs text-muted-foreground">{paidOn}</p>
              </div>
              <span className="shrink-0 font-semibold tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(payment.amount)}
              </span>
            </div>
            {href && (
              <Link
                href={href}
                aria-label={linkName}
                className="inline-flex min-h-11 items-center font-medium text-primary-strong underline-offset-2 hover:underline md:min-h-8"
              >
                {SEE_BILLS_LABEL}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
};
