'use client';

import { FreeBalanceSection } from '@/components/cards/free-balance-section';
import { Section } from '@/components/cards/section';
import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { PeriodRow } from '@/components/layout/period-row';
import { TransactionItem } from '@/components/list/transaction-item';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { TransactionTabs } from '@/forms/transaction.tabs';
import { FN_UTILS_DATE } from '@/lib/date';
import { ROUTES } from '@/lib/routes';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AccountsOverviewSection } from './accounts-overview-section';
import { CategoryBlocksSection } from './category-blocks-section';
import { useDashboardAction } from './dashboard.action';
import { FlowCards } from './flow-cards';
import { PeriodCalendarSection } from './period-calendar-section';
import { SetupChecklist } from './setup-checklist';
import { SubscriptionsNotice } from './subscriptions-notice';

const DashboardPage = () => {
  const { data, loading, retry } = useDashboardAction();
  // Estável durante a vida da página: ler o relógio no render quebraria a pureza.
  const [today] = useState(() => FN_UTILS_DATE.today());
  const {
    forecast,
    accounts,
    subs,
    samePoint,
    recentTransactions,
    chartSeries,
    stats,
    cardBills,
    isPastPeriod,
  } = data;
  const {
    isPostingOverview,
    overviewError,
    forecastLoading,
    forecastError,
    accountsLoading,
    accountsError,
    cardBillsLoading,
    cardBillsError,
  } = loading;

  return (
    <Fade>
      <Header
        title="Início"
        showPeriod
        actions={[
          <BaseDialog
            key="new-transaction-dialog"
            title="Nova transação"
            description="Adicione uma nova transação"
            trigger={
              <BaseButton clickAction="create" className="flex items-center justify-start">
                Nova transação
              </BaseButton>
            }
          >
            <TransactionTabs />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: Plus,
            label: 'Nova transação',
            dialogTitle: 'Nova transação',
            dialogDescription: 'Adicione uma nova transação',
            children: <TransactionTabs />,
          },
        ]}
      />

      <StaggeredFade
        variant="default"
        className="grid size-full min-h-0 grid-cols-[minmax(0,1fr)] content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4"
        // O período só ocupa esta linha no celular; acima disso ela fica vazia e o gap sobra.
        itemClassNames={['min-w-0 tablet:-mb-3']}
      >
        <PeriodRow />
        <SubscriptionsNotice subscriptions={subs} />
        <SetupChecklist />
        {/* A ordem do DOM é a do celular: a partir de lg cada bloco tem posição própria. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 tablet:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto_auto]">
          <div
            data-block="free-balance"
            className="min-w-0 tablet:col-span-2 lg:col-span-4 lg:col-start-1 lg:row-start-1"
          >
            <FreeBalanceSection
              forecast={forecast}
              accounts={accounts}
              accountsLoading={accountsLoading}
              accountsError={accountsError}
              today={today}
              loading={forecastLoading}
              error={forecastError}
              onRetry={retry.forecast}
              isPastPeriod={isPastPeriod}
            />
          </div>
          <div
            data-block="calendar"
            className="min-w-0 tablet:col-span-2 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1"
          >
            <PeriodCalendarSection
              forecast={forecast}
              forecastLoading={forecastLoading}
              forecastError={forecastError}
              onRetryForecast={retry.forecast}
              cardBills={cardBills}
              loading={cardBillsLoading}
              error={cardBillsError}
              onRetry={retry.cardBills}
            />
          </div>
          <div
            data-block="flows"
            className="min-w-0 tablet:col-span-2 lg:col-span-8 lg:col-start-5 lg:row-start-3"
          >
            <FlowCards stats={stats} samePoint={samePoint} loading={isPostingOverview} />
          </div>
          <div
            data-block="categories"
            className="min-w-0 lg:col-span-4 lg:col-start-1 lg:row-span-2 lg:row-start-2"
          >
            <CategoryBlocksSection
              series={chartSeries}
              stats={stats}
              loading={isPostingOverview}
              error={overviewError}
              onRetry={retry.overview}
            />
          </div>
          <div
            data-block="accounts"
            className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-4 lg:self-start"
          >
            <AccountsOverviewSection cardBills={cardBills} />
          </div>
          <div
            data-block="recent"
            className="min-w-0 tablet:col-span-2 lg:col-span-7 lg:col-start-6 lg:row-start-4 lg:self-start"
          >
            <Section
              title="Transações recentes"
              action={
                <Link
                  href={ROUTES.TRANSACTIONS}
                  className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Ver todas
                </Link>
              }
            >
              {isPostingOverview ? (
                <div className="space-y-3" aria-label="Carregando transações">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                </div>
              ) : overviewError ? (
                <BlockError
                  message="Não foi possível carregar as transações."
                  onRetry={retry.overview}
                />
              ) : recentTransactions.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  Nenhuma transação neste período.
                </p>
              ) : (
                <ul aria-label="Transações recentes">
                  {recentTransactions.map((transaction) => (
                    <TransactionItem key={transaction.id} {...transaction} />
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>
      </StaggeredFade>
    </Fade>
  );
};

export default DashboardPage;
