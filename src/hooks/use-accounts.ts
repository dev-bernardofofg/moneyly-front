import { useGetAccounts } from '@/api/generated/hooks/accounts/accounts';
import type { AccountLabelSource } from '@/types/hooks.type';

export const accountLabel = (account: AccountLabelSource) => {
  if (account.type === 'credit_card') return `${account.name} (cartão)`;
  if (account.type === 'savings') return `${account.name} (caixinha)`;
  return account.name;
};

export const useAccounts = () => {
  const { data, isLoading, isError } = useGetAccounts();
  const accounts = data?.data == null ? [] : data.data;

  return {
    accounts,
    isLoading,
    isError,
    defaultAccountId: accounts.find((account) => account.isDefault)?.id,
    options: accounts.map((account) => ({ label: accountLabel(account), value: account.id })),
    nameById: new Map(accounts.map((account) => [account.id, accountLabel(account)])),
  };
};
