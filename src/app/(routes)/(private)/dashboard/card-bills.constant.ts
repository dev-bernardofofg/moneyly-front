// Parte da fatura que veio do valor informado, sem categoria.
export const UNDETAILED_LABEL = 'Não detalhado';
export const OTHER_LABEL = 'Outras';
export const MAX_BILL_CATEGORIES = 5;

// A partir daqui a compra seguinte pode ser recusada: vale avisar.
export const LIMIT_ALERT_RATIO = 0.9;

export const CARD_BILLS_HEADING = {
  open: { title: 'Faturas abertas', caption: 'Total a pagar' },
  period: { title: 'Faturas do período', caption: 'Total que fecha neste período' },
} as const;
export const CARD_BILLS_NEUTRAL_TITLE = 'Faturas';
export const BILLS_IN_CALENDAR_CAPTION = 'Inclui as faturas que estão no calendário.';
export const PREDICTED_CHARGES_LABEL = 'cobranças previstas no cartão';
export const PREVIOUS_CREDIT_LABEL = 'crédito da fatura anterior';
export const PENDING_LABEL = 'pendente';
export const BILL_PAID_TOAST = { message: 'Fatura marcada como paga', undo: 'Desfazer' } as const;
export const DUE_DATE_PATTERN = 'dd/MM';
export const BILL_DAY_PATTERN = 'yyyy-MM-dd';
