import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IBillInstallmentsProps } from '@/types/routes-card-bills.type';
import { UNDETAILED_KEY } from './card-bills.constant';
import { billBreakdown, installmentsOf } from './card-bills.helpers';
import { InstallmentRows } from './installment-rows';

export const BillInstallments = ({ bill, items }: IBillInstallmentsProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  // O que as parcelas não explicam (valor informado) fecha a conta com o total.
  const rest = billBreakdown(bill).find((part) => part.key === UNDETAILED_KEY);

  return (
    <ul className="w-full">
      <InstallmentRows rows={installmentsOf(items, bill.dueDate)} />
      {rest && (
        <li className="flex justify-between gap-3 py-1 text-sm">
          <span>{rest.name}</span>
          <span className="shrink-0 tabular-nums">{money(rest.amount)}</span>
        </li>
      )}
    </ul>
  );
};
