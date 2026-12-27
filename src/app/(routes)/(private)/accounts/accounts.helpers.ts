import type { Account } from '@/api/generated/types/Account';
import { savingsBalance, savingsRateLabel } from '@/components/cards/savings-yield.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IAccountBadge, IAccountTotals } from '@/types/routes-accounts.type';
import { DATA_THROUGH_PREFIX, NO_DATA_LABEL } from './accounts.constant';
import { DAY_MONTH_PATTERN } from './money-flow.constant';
import { sumAmounts } from './money-flow-parts.helpers';

export const dataThroughLabel = (account: Account): IAccountBadge | null => {
  if (!account.freshness) return null;
  const late = account.freshness !== 'fresh';
  if (account.freshness === 'empty' || !account.dataThrough) return { text: NO_DATA_LABEL, late };
  const day = FN_UTILS_DATE.formatInBusinessTZ(account.dataThrough, DAY_MONTH_PATTERN);
  return { text: `${DATA_THROUGH_PREFIX} ${day}`, late };
};

// Caixinha não tem extrato: no lugar da data vai o percentual.
export const accountBadge = (account: Account): IAccountBadge | null => {
  if (account.type !== 'savings') return dataThroughLabel(account);
  const rate = savingsRateLabel(account);
  if (!rate) return null;
  return { text: rate, late: false };
};

export const accountBalance = (account: Account): number | null => {
  if (account.type === 'savings') return savingsBalance(account);
  if (account.currentBalance == null) return null;
  return account.currentBalance;
};

const sumKnown = (accounts: Account[]): number | null => {
  const known = accounts.flatMap((account) => {
    const amount = accountBalance(account);
    if (amount === null) return [];
    return [{ amount }];
  });
  if (known.length === 0) return null;
  return sumAmounts(known);
};

export const accountTotals = (accounts: Account[]): IAccountTotals => {
  const checking = accounts.filter((account) => account.type === 'checking');
  return {
    checking: sumKnown(checking),
    isPartial: checking.some((account) => accountBalance(account) === null),
    saved: sumKnown(accounts.filter((account) => account.type === 'savings')),
  };
};
