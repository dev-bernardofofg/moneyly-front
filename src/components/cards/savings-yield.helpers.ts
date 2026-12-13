import type { Account } from '@/api/generated/types/Account';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';

// currentBalance não tem rendimento: o saldo da caixinha na tela soma a estimativa.
export const savingsBalance = (account: Account): number | null => {
  if (account.currentBalance == null) return null;
  let estimated = 0;
  if (account.estimatedYield) estimated = account.estimatedYield;
  return account.currentBalance + estimated;
};

export const describeSavingsYield = (account: Account): string | null => {
  if (account.cdiPercent == null || account.currentBalance == null) return null;
  const rate = `${account.cdiPercent}% do CDI`;
  if (!account.yieldThrough || account.estimatedYield == null) {
    return `${rate} · aguardando o CDI publicado`;
  }

  const amount = FN_UTILS_NUMBERS.formatCurrency(account.estimatedYield);
  const through = FN_UTILS_DATE.formatInBusinessTZ(account.yieldThrough, 'dd/MM');
  return `inclui ~${amount} de rendimento estimado · ${rate} · CDI até ${through}`;
};
