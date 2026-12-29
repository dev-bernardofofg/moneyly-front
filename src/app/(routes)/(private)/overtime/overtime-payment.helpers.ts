import { daysUntilNextPayment } from '@/components/cards/free-balance-section.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IPaymentInput, PaymentNote } from '@/types/routes-overtime.type';
import { shiftMonth } from './overtime-month-navigator.helpers';
import { monthKey, monthOfDay } from './overtime.helpers';

// As horas do mês M entram no salário do mês M+1.
export const describePayment = ({ viewed, nextPayment, today }: IPaymentInput): PaymentNote => {
  const viewedKey = monthKey(viewed);
  let paidOn = today;
  if (nextPayment) paidOn = FN_UTILS_DATE.businessDay(nextPayment.date);
  const workedKey = monthKey(shiftMonth(monthOfDay(paidOn), -1));

  if (nextPayment && viewedKey === workedKey) {
    const { date, salary, overtime, total } = nextPayment;
    const daysLeft = daysUntilNextPayment(date, today);
    return { kind: 'next', date: paidOn, daysLeft, salary, overtime, total };
  }

  return {
    kind: 'entry',
    hasEntered: viewedKey < workedKey,
    salaryMonth: shiftMonth(viewed, 1).month,
  };
};
