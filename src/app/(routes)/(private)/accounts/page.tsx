'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseButton } from '@/components/clickable/base-button';
import { RowActionsMenu } from '@/components/tables/row-actions-menu';
import { BaseDialog } from '@/components/portals/base-dialog';
import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { FN_UTILS_DATE } from '@/lib/date';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { useDeleteAccountsId, useGetAccounts } from '@/api/generated/hooks/accounts/accounts';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import type { CustomAxiosError } from '@/types/error.type';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQueryClient } from '@tanstack/react-query';
import { CreditCard, Landmark, PencilIcon, PiggyBank, Trash2, WalletCards } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AccountPeriodSummary } from './account-period-summary';
import { TransfersSection } from './transfers-section';
import { toast } from 'sonner';

const AccountsPage = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useGetAccounts();
  const accounts = data?.data == null ? [] : data.data;

  const remove = useDeleteAccountsId({
    mutation: {
      onSuccess: () => {
        toast.success('Conta removida');
        freeBalanceQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: unknown) => toast.error(getErrorMessage(error as CustomAxiosError)),
    },
  });

  return (
    <Fade>
      <Header
        title="Contas e cartões"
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
      <div className="grid content-start gap-2 overflow-y-auto p-2 sm:grid-cols-2 xl:grid-cols-3">
        <div className="sm:col-span-2 xl:col-span-3">
          <PeriodNavigatorWrapper />
        </div>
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
            <article
              key={account.id}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-strong">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="truncate">{account.name}</span>
                    {account.isDefault && <Badge variant="outline">Padrão</Badge>}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {isCard
                      ? `Cartão · fecha dia ${account.closingDay} · vence dia ${account.dueDay}`
                      : typeLabel}
                  </p>
                  {!isCard &&
                    (account.currentBalance != null ? (
                      <p className="text-sm">
                        Saldo atual{' '}
                        <span
                          className={cn(
                            'font-semibold tabular-nums',
                            account.currentBalance < 0
                              ? 'text-expense-strong'
                              : 'text-income-strong'
                          )}
                        >
                          {FN_UTILS_NUMBERS.formatCurrency(account.currentBalance)}
                        </span>
                        {account.openingBalanceDate && (
                          <span className="text-xs text-muted-foreground">
                            {' · desde '}
                            {FN_UTILS_DATE.formatInBusinessTZ(account.openingBalanceDate, 'dd/MM')}
                          </span>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Informe o saldo inicial para ver o saldo atual.
                      </p>
                    ))}
                </div>
                <div className="md:hidden">
                  <RowActionsMenu title={account.name}>{actions}</RowActionsMenu>
                </div>
              </div>
              {!isSavings && <AccountPeriodSummary accountId={account.id} isCard={isCard} />}
              <div className="hidden justify-end gap-2 md:flex">{actions}</div>
            </article>
          );
        })}
        <div className="sm:col-span-2 xl:col-span-3">
          <TransfersSection />
        </div>
      </div>
    </Fade>
  );
};

export default AccountsPage;
