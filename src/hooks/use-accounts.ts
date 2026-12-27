import { useGetAccounts } from '@/api/generated/hooks/accounts/accounts';
import type { AccountLabelSource } from '@/types/hooks.type';

export const accountLabel = (account: AccountLabelSource) => {
  if (account.type === 'credit_card') return `${account.name} (cartão)`;
  if (account.type === 'savings') return `${account.name} (caixinha)`;
  return account.name;
};

export const useAccounts = () => {
  const { data, isLoading, isError, refetch } = useGetAccounts();
  const accounts = data?.data == null ? [] : data.data;

  // Caixinha só recebe transferência: o back recusa transação e recorrência nela.
  const postableAccounts = accounts.filter((account) => account.type !== 'savings');

  return {
    accounts,
    isLoading,
    isError,
    retry: () => refetch(),
    defaultAccountId: accounts.find((account) => account.isDefault)?.id,
    options: accounts.map((account) => ({ label: accountLabel(account), value: account.id })),
    postableOptions: postableAccounts.map((account) => ({
      label: accountLabel(account),
      value: account.id,
    })),
    nameById: new Map(accounts.map((account) => [account.id, accountLabel(account)])),
  };
};
