'use client';

import type { IAccountsOverviewSectionProps } from '@/types/routes-dashboard.type';
import { Section } from '@/components/cards/section';
import { savingsBalance } from '@/components/cards/savings-yield.helpers';
import { Skeleton } from '@/components/ui/skeleton';
import { useAccounts } from '@/hooks/use-accounts';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import { Wallet } from 'lucide-react';
import { AccountGroup } from './account-group';
import { AccountRow } from './account-row';
import { isLimitAlmostUsed } from './card-bills.helpers';

/** Onde está o dinheiro agora: saldo de cada conta e quanto cada cartão ainda tem de limite. */
export const AccountsOverviewSection = ({ cardBills }: IAccountsOverviewSectionProps) => {
  const { accounts, isLoading } = useAccounts();
  const checking = accounts.filter((account) => account.type === 'checking');
  const cards = accounts.filter((account) => account.type === 'credit_card');
  const savings = accounts.filter((account) => account.type === 'savings');
  const known = checking.filter((account) => account.currentBalance != null);
  const total = known.reduce((sum, account) => {
    let balance = 0;
    if (account.currentBalance != null) balance = account.currentBalance;
    return sum + balance;
  }, 0);
  const limitOf = (accountId: string) => {
    const limit = cardBills?.bills.find((bill) => bill.accountId === accountId)?.limit;
    if (limit != null) return limit;
    return null;
  };

  return (
    <Section Icon={Wallet} title="Suas contas">
      {isLoading ? (
        <div className="space-y-2" aria-label="Carregando contas">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="sr-only">Saldo em contas</p>
            <p
              className={cn(
                'mb-3 text-2xl font-semibold tabular-nums',
                total < 0 && 'text-expense-strong'
              )}
            >
              {known.length ? FN_UTILS_NUMBERS.formatCurrency(total) : '—'}
            </p>
            <ul aria-label="Contas">
              {checking.map((account) => (
                <AccountRow
                  key={account.id}
                  name={account.name}
                  amount={account.currentBalance}
                  missingLabel="Informar saldo"
                />
              ))}
            </ul>
            {known.length > 0 && known.length < checking.length && (
              <p className="mt-2 text-sm text-muted-foreground">
                O total soma só as contas com saldo inicial informado.
              </p>
            )}
          </div>
          {savings.length > 0 && (
            <AccountGroup label="Guardado, fora do Saldo Livre">
              {savings.map((account) => (
                <AccountRow
                  key={account.id}
                  name={account.name}
                  amount={savingsBalance(account)}
                  missingLabel="Informar saldo"
                />
              ))}
            </AccountGroup>
          )}
          {cards.length > 0 && (
            <AccountGroup label="Limite disponível">
              {cards.map((card) => {
                const limit = limitOf(card.id);
                return (
                  <AccountRow
                    key={card.id}
                    name={card.name}
                    amount={limit?.available}
                    missingLabel="Informar limite"
                    note={limit && isLimitAlmostUsed(limit) ? 'quase no fim' : undefined}
                    muted
                  />
                );
              })}
            </AccountGroup>
          )}
        </div>
      )}
    </Section>
  );
};
