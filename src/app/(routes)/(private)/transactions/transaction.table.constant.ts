import type { TransactionListItem } from '@/api/generated';

export const PAYMENT_METHOD_LABELS: Record<
  NonNullable<TransactionListItem['paymentMethod']>,
  string
> = {
  pix: 'Pix',
  debit: 'Débito',
  boleto: 'Boleto',
  refund: 'Estorno',
};

export const NO_CATEGORY_LABEL = 'Nenhuma categoria';
export const UNKNOWN_ACCOUNT_NAME = '—';
export const DAY_PATTERN = 'd MMM';
export const VISIBLE_TAGS = 2;
