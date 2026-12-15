import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { SalaryMarkerProps } from '@/types/routes-dashboard.type';
import { DUE_DATE_PATTERN } from './card-bills.constant';

// Faturas acima desta linha já saíram do Saldo Livre; as de baixo ficam para o salário seguinte.
export const SalaryMarker = ({ nextPayment }: SalaryMarkerProps) => (
  <li className="flex items-center gap-3 py-2 text-sm font-medium text-primary-strong">
    <span className="shrink-0">
      {nextPayment.overtime > 0 ? 'Salário + horas' : 'Salário'}{' '}
      {FN_UTILS_DATE.formatInBusinessTZ(nextPayment.date, DUE_DATE_PATTERN)}
    </span>
    <span className="h-px flex-1 bg-primary-strong/40" aria-hidden />
    <span className="shrink-0 pr-7 tabular-nums">
      + {FN_UTILS_NUMBERS.formatCurrency(nextPayment.total)}
    </span>
  </li>
);
