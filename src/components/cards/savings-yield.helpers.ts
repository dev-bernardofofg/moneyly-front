import type { Account } from '@/api/generated/types/Account';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { SAVINGS_YIELD_PENDING } from './savings-yield.constant';

// currentBalance não tem rendimento: o saldo da caixinha na tela soma a estimativa.
export const savingsBalance = (account: Account): number | null => {
  if (account.currentBalance == null) return null;
  let estimated = 0;
  if (account.estimatedYield) estimated = account.estimatedYield;
  return account.currentBalance + estimated;
};

export const savingsRateLabel = (account: Account): string | null => {
  if (account.cdiPercent == null) return null;
  return `${account.cdiPercent}% do CDI`;
};

// Só há valor quando o back já usou algum CDI publicado.
export const savingsYieldAmount = (account: Account): string | null => {
  if (account.estimatedYield == null || !account.yieldThrough) return null;
  return `+${FN_UTILS_NUMBERS.formatCurrency(account.estimatedYield)}`;
};

export const savingsYieldCaption = (account: Account): string | null => {
  if (account.cdiPercent == null || account.currentBalance == null) return null;
  if (!account.yieldThrough) return SAVINGS_YIELD_PENDING;
  const through = FN_UTILS_DATE.formatInBusinessTZ(account.yieldThrough, 'dd/MM');
  return `rendimento estimado até ${through}`;
};
