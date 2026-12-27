import {
  getDeleteAccountsIdBillPaymentDueDateMutationKey,
  getPostAccountsIdBillPaymentMutationKey,
} from '@/api/generated/hooks/accounts/accounts';
import type {
  DeleteAccountsIdBillPaymentDueDateMutationVariables,
  PostAccountsIdBillPaymentMutationVariables,
} from '@/api/generated/hooks/accounts/accounts';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IPaymentOutcome, ISentPayment } from '@/types/components-cards.type';
import type { Mutation } from '@tanstack/react-query';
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

export const pendingMarks = () => ({
  mutationKey: getPostAccountsIdBillPaymentMutationKey(),
  status: 'pending' as const,
});

export const pendingUndos = () => ({
  mutationKey: getDeleteAccountsIdBillPaymentDueDateMutationKey(),
  status: 'pending' as const,
});

export const markedBill = ({ state }: Pick<Mutation, 'state'>) =>
  state.variables as PostAccountsIdBillPaymentMutationVariables;

export const undoneBill = ({ state }: Pick<Mutation, 'state'>) =>
  state.variables as DeleteAccountsIdBillPaymentDueDateMutationVariables;

// Com marcação e desfazer pendentes no mesmo cartão, vale o último envio.
export const latestPaymentDay = (
  marks: Pick<Mutation, 'state'>[],
  undos: Pick<Mutation, 'state'>[],
  accountId: string
): string | null => {
  const marked = marks.map((mutation): ISentPayment => {
    const { id, data } = markedBill(mutation);
    const sent: ISentPayment = { id, submittedAt: mutation.state.submittedAt };
    if (data) sent.dueDate = data.dueDate;
    return sent;
  });
  const undone = undos.map((mutation): ISentPayment => {
    const { id, dueDate } = undoneBill(mutation);
    return { id, dueDate, submittedAt: mutation.state.submittedAt };
  });

  let latest: ISentPayment | undefined;
  for (const sent of [...marked, ...undone]) {
    if (sent.id !== accountId || !sent.dueDate) continue;
    if (!latest || sent.submittedAt > latest.submittedAt) latest = sent;
  }
  if (latest?.dueDate) return latest.dueDate;
  return null;
};
