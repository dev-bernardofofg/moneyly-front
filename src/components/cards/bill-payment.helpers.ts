import { FN_UTILS_DATE } from '@/lib/date';
import type { IPaymentOutcome } from '@/types/components-cards.type';
import { BILL_PAID_TOAST, DUE_DATE_PATTERN, PAYMENT_UNDONE_MESSAGE } from './bill-payment.constant';

// `dueDay` já é o dia em São Paulo (yyyy-MM-dd).
export const describePaidBill = (name: string, dueDay: string): string =>
  `${name}, vencimento ${FN_UTILS_DATE.formatDay(dueDay, DUE_DATE_PATTERN)}`;

// Só anuncia o que a tela já mostra: a resposta chega antes da fatura atualizada.
export const paymentAnnouncement = ({ isPaid, isMarked, isUnmarked }: IPaymentOutcome): string => {
  if (isPaid && isMarked) return BILL_PAID_TOAST.message;
  if (!isPaid && isUnmarked) return PAYMENT_UNDONE_MESSAGE;
  return '';
};
