import type { FlowLevel } from '@/types/routes-accounts.type';

export const EXPENSE_CATEGORIES_SHOWN = 7;
export const ACCOUNT_CATEGORIES_SHOWN = 5;
export const REST_LABEL = 'Demais';
export const UNKNOWN_CARD_LABEL = 'Cartão não identificado';

export const INCOME_LABEL = 'Entrou';
export const EXPENSES_LABEL = 'Gastos';
export const BILLS_LABEL = 'Faturas';
export const FROM_SAVINGS_PREFIX = 'Veio de';
export const TO_SAVINGS_PREFIX = 'Foi para';
export const REMOVED_SUFFIX = '(removida)';
export const UNKNOWN_ACCOUNT_LABEL = 'Conta removida';
export const PATH_SEPARATOR = ' → ';

export const INCOME_NODE_ID = 'income';
export const EXPENSES_NODE_ID = 'expenses';
export const BILLS_NODE_ID = 'bills';
export const ACCOUNT_NODE_PREFIX = 'account:';
export const SOURCE_NODE_PREFIX = 'from:';
export const TARGET_NODE_PREFIX = 'to:';
export const INCOME_CATEGORY_PREFIX = 'in:';
export const EXPENSE_CATEGORY_PREFIX = 'out:';
export const REST_NODE_ID = 'out:rest';
export const BILL_NODE_PREFIX = 'bill:';
export const UNKNOWN_CARD_KEY = 'unknown';
export const PARTIAL_BILL_KEY = 'paid';

export const BILL_MONTH_PATTERN = 'MMM';
export const BILL_PAYMENT_PATTERN = 'dd/MM';

export const PERCENT = 100;
export const MAX_PARTIAL_PERCENT = 99;
export const TINY_SHARE_LABEL = 'menos de 1%';

export const SOURCE_COLUMN = 0;
export const OWN_COLUMN = 1;
export const TARGET_COLUMN = 2;
export const LEFT_COLUMN = 0;
export const RIGHT_COLUMN = 1;

export const DEFAULT_NODE_RANK = 0;
export const REST_NODE_RANK = 1;
export const BILLS_NODE_RANK = 1;
export const EXPENSES_NODE_RANK = 2;

export const KEY_SEPARATOR = '|';
export const ALL_LEVEL: FlowLevel = { kind: 'all' };
