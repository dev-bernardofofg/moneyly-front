'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseButton } from '@/components/clickable/base-button';
import { RowActionsMenu } from '@/components/tables/row-actions-menu';
import { BaseDialog } from '@/components/portals/base-dialog';
import { PeriodRow } from '@/components/layout/period-row';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { useDeleteAccountsId, useGetAccounts } from '@/api/generated/hooks/accounts/accounts';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { getGetOverviewMoneyFlowQueryKey } from '@/api/generated/hooks/overview/overview';
import type { CustomAxiosError } from '@/types/error.type';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQueryClient } from '@tanstack/react-query';
import { CreditCard, Landmark, PencilIcon, PiggyBank, Trash2, WalletCards } from 'lucide-react';
import { cn } from '@/lib/utils';
import { savingsBalance, savingsRateLabel } from '@/components/cards/savings-yield.helpers';
import { AccountPeriodSummary } from './account-period-summary';
import { SavingsYieldNote } from './savings-yield-note';
import { TransfersSection } from './transfers-section';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';

const AccountsPage = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useGetAccounts();
  const accounts = data?.data == null ? [] : data.data;
  const knownBalances = accounts.filter(
    (account) => account.type === 'checking' && account.currentBalance != null
  );
  const totalBalance = knownBalances.reduce((sum, account) => {
    let balance = 0;
    if (account.currentBalance != null) balance = account.currentBalance;
    return sum + balance;
  }, 0);

  const remove = useDeleteAccountsId({
    mutation: {
      onSuccess: () => {
        toast.success('Conta removida');
        [getGetOverviewMoneyFlowQueryKey(), ...freeBalanceQueryKeys()].forEach((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        );
      },
      onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
    },
  });

  return (
    <Fade>
      <Header
        title="Contas e cartões"
        showPeriod
        actions={[
          <BaseDialog
            key="new-account-dialog"
            title="Nova conta ou cartão"
            description="Cadastre de onde o dinheiro sai"
            trigger={<BaseButton clickAction="create">Nova conta</BaseButton>}
          >
            <UpsertAccountForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: WalletCards,
            label: 'Nova conta',
            dialogTitle: 'Nova conta, cartão ou caixinha',
            dialogDescription: 'Cadastre de onde o dinheiro sai e onde ele fica guardado',
            children: <UpsertAccountForm />,
          },
        ]}
      />
      {/* content-start: o Fade dá 1fr de altura; sem isso as linhas do grid esticam e os cards ficam gigantes. */}
      <div className="grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4 sm:grid-cols-2">
        <div className="sm:col-span-2 tablet:hidden">
          <PeriodRow />
        </div>
        {knownBalances.length > 0 && (
          <section className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-2xl border border-border bg-highlight p-5 md:p-6 sm:col-span-2">
            <div>
              <p className="text-[13px] font-medium text-muted-foreground">Saldo em contas</p>
              <p
                className={cn(
                  'mt-1 text-4xl font-semibold leading-none tabular-nums',
                  totalBalance < 0 ? 'text-expense-strong' : 'text-foreground'
                )}
              >
                {FN_UTILS_NUMBERS.formatCurrency(totalBalance)}
              </p>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              O total soma só as contas com saldo inicial informado.
            </p>
          </section>
        )}
        {isLoading &&
          Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        {accounts.map((account) => {
          const isCard = account.type === 'credit_card';
          const isSavings = account.type === 'savings';
          let Icon = Landmark;
          if (isCard) Icon = CreditCard;
          if (isSavings) Icon = PiggyBank;
          let typeLabel = 'Conta corrente';
          if (isSavings) typeLabel = 'Caixinha';
          const rateLabel = isSavings ? savingsRateLabel(account) : null;
          if (rateLabel) typeLabel = `Caixinha · ${rateLabel}`;
          let balance = account.currentBalance;
          if (isSavings) balance = savingsBalance(account);
          const actions = (
            <>
              <BaseDialog
                title="Editar conta"
                description={account.name}
                trigger={
                  <RowActionButton
                    icon={PencilIcon}
                    label="Editar"
                    accessibleName={`Editar ${account.name}`}
                  />
                }
              >
                <UpsertAccountForm account={account} />
              </BaseDialog>
              {!account.isDefault && (
                <ConfirmActionForm
                  isLoading={remove.isPending}
                  onConfirm={() => remove.mutate({ id: account.id })}
                  title="Remover conta"
                  description="As transações já lançadas continuam no histórico."
                  trigger={
                    <RowActionButton
                      icon={Trash2}
                      label="Remover"
                      destructive
                      accessibleName={`Remover ${account.name}`}
                    />
                  }
                />
              )}
            </>
          );
          return (
            <article key={account.id} className="flex flex-col gap-3 rounded-2xl border glass p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-semibold leading-tight">
                    <span className="truncate">{account.name}</span>
                    {account.isDefault && (
                      <Badge className="border-transparent bg-highlight text-primary-strong hover:bg-highlight">
                        Padrão
                      </Badge>
                    )}
                  </h2>
                  <p className="text-[13px] text-muted-foreground">
                    {isCard
                      ? `Cartão · fecha dia ${account.closingDay} · vence dia ${account.dueDay}`
                      : typeLabel}
                  </p>
                </div>
                <div className="hidden gap-0.5 md:flex">{actions}</div>
                <div className="md:hidden">
                  <RowActionsMenu title={account.name}>{actions}</RowActionsMenu>
                </div>
              </div>
              {!isCard &&
                (balance != null ? (
                  <div>
                    <p
                      className={cn(
                        'text-[30px] font-semibold leading-none tabular-nums',
                        balance < 0 ? 'text-expense-strong' : 'text-foreground'
                      )}
                    >
                      {FN_UTILS_NUMBERS.formatCurrency(balance)}
                    </p>
                    <p className="mt-2 text-[13px] text-muted-foreground">
                      Saldo atual
                      {account.openingBalanceDate &&
                        ` · desde ${FN_UTILS_DATE.formatInBusinessTZ(account.openingBalanceDate, 'dd/MM')}`}
                    </p>
                  </div>
                ) : (
                  <p className="text-[13px] text-muted-foreground">
                    Informe o saldo inicial para ver o saldo atual.
                  </p>
                ))}
              {isSavings && balance != null && <SavingsYieldNote account={account} />}
              {!isSavings && <AccountPeriodSummary accountId={account.id} isCard={isCard} />}
            </article>
          );
        })}
        <div className="sm:col-span-2">
          <TransfersSection />
        </div>
      </div>
    </Fade>
  );
};

export default AccountsPage;
