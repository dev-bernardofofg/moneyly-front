// Parte da fatura que veio do valor informado, sem categoria.
export const UNDETAILED_LABEL = 'Sem detalhe';
export const UNDETAILED_COLOR = 'hsl(var(--muted-foreground))';

// `open`: período atual, cada cartão com a fatura que falta pagar. `period`: as que vencem nele.
export const CARD_BILLS_HEADING = {
  open: { title: 'Faturas abertas', caption: 'Total a pagar' },
  period: { title: 'Faturas do período', caption: 'Total que vence neste período' },
} as const;
// Sem dados ainda não se sabe o modo.
export const CARD_BILLS_NEUTRAL_TITLE = 'Faturas';
export const DUE_DATE_PATTERN = 'dd/MM';
// Dia do vencimento como a API de pagamento de fatura espera.
export const BILL_DAY_PATTERN = 'yyyy-MM-dd';
