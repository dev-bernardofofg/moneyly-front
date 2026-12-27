'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { PeriodRow } from '@/components/layout/period-row';
import { Fade } from '@/components/motions/fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { BILLS_ERROR_MESSAGE } from '@/constants/card-bills.constant';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { WalletCards } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useRef } from 'react';
import { AccountTiles } from './account-tiles';
import { AccountTotals } from './account-totals';
import { useAccountsAction } from './accounts.action';
import {
  ACCOUNTS_ERROR_MESSAGE,
  INVITE_DESCRIPTION,
  INVITE_LABEL,
  NEW_ACCOUNT_DESCRIPTION,
  NEW_ACCOUNT_FAB_DESCRIPTION,
  NEW_ACCOUNT_FAB_TITLE,
  NEW_ACCOUNT_LABEL,
  NEW_ACCOUNT_TITLE,
  PAGE_TITLE,
} from './accounts.constant';
import { AccountsSkeleton } from './accounts-skeleton';
import { CardTiles } from './card-tiles';
import { CardsSkeleton } from './cards-skeleton';
import { revealPanel } from './money-flow-panel.helpers';
import { MoneyFlowSection } from './money-flow-section';
import { useMoneyFlowAction } from './money-flow.action';

const AccountsPage = () => {
  const {
    holdings,
    cards,
    showOwed,
    totals,
    isLoading,
    hasError,
    isEmpty,
    retry,
    bills,
    owedTotal,
    billsLoading,
    billsError,
    retryBills,
    isRemoving,
    remove,
  } = useAccountsAction();
  const moneyFlow = useMoneyFlowAction();
  const chartRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  let openId: string | null = null;
  if (moneyFlow.level.kind === 'account') openId = moneyFlow.level.accountId;

  const openAccount = (accountId: string) => {
    moneyFlow.open({ kind: 'account', accountId });
    revealPanel(chartRef.current, reducedMotion);
  };

  return (
    <Fade>
      <Header
        title={PAGE_TITLE}
        showPeriod
        actions={[
          <BaseDialog
            key="new-account-dialog"
            title={NEW_ACCOUNT_TITLE}
            description={NEW_ACCOUNT_DESCRIPTION}
            trigger={<BaseButton clickAction="create">{NEW_ACCOUNT_LABEL}</BaseButton>}
          >
            <UpsertAccountForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: WalletCards,
            label: NEW_ACCOUNT_LABEL,
            dialogTitle: NEW_ACCOUNT_FAB_TITLE,
            dialogDescription: NEW_ACCOUNT_FAB_DESCRIPTION,
            children: <UpsertAccountForm />,
          },
        ]}
      />
      {/* content-start: o Fade dá 1fr de altura; sem isso as linhas do grid esticam os blocos. */}
      <div className="grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4">
        <div className="tablet:hidden">
          <PeriodRow />
        </div>
        {hasError && <BlockError message={ACCOUNTS_ERROR_MESSAGE} onRetry={retry} />}
        {isLoading && <AccountsSkeleton />}
        {isEmpty && (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">{INVITE_DESCRIPTION}</p>
            <BaseDialog
              title={NEW_ACCOUNT_TITLE}
              description={NEW_ACCOUNT_DESCRIPTION}
              trigger={<BaseButton clickAction="create">{INVITE_LABEL}</BaseButton>}
            >
              <UpsertAccountForm />
            </BaseDialog>
          </div>
        )}
        <AccountTotals
          totals={totals}
          showOwed={showOwed}
          owed={owedTotal}
          owedLoading={billsLoading}
        />
        {holdings.length > 0 && (
          <AccountTiles
            accounts={holdings}
            openId={openId}
            disabled={!moneyFlow.flow || moneyFlow.isStale}
            isRemoving={isRemoving}
            onOpen={openAccount}
            onRemove={remove}
          />
        )}
        {!isEmpty && (
          <div ref={chartRef} className="min-w-0 scroll-my-3">
            <MoneyFlowSection action={moneyFlow} />
          </div>
        )}
        {isLoading && <CardsSkeleton />}
        {cards.length > 0 && (
          <>
            {billsError && <BlockError message={BILLS_ERROR_MESSAGE} onRetry={retryBills} />}
            <CardTiles
              cards={cards}
              bills={bills}
              isLoading={billsLoading}
              isRemoving={isRemoving}
              onRemove={remove}
            />
          </>
        )}
      </div>
    </Fade>
  );
};

export default AccountsPage;
