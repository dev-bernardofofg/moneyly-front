'use client';

import { BaseCard } from '@/components/cards/base-card';
import { MonthlyHistoryChart } from '@/components/charts/monthly-history-chart';
import { BaseButton } from '@/components/clickable/base-button';
import { PeriodRow } from '@/components/layout/period-row';
import { TransactionItem } from '@/components/list/transaction-item';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseStats } from '@/components/stats/base-stats';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { TransactionTabs } from '@/forms/transaction.tabs';
import { RecentTransactionItem } from '@/api/generated';
import type { DashboardAlert } from '@/types/routes-dashboard.type';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import {
  ArrowRight,
  Loader2,
  Plus,
  Receipt,
  RefreshCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DASHBOARD_STATS_CONFIG, useDashboardAction } from './dashboard.action';
import { AccountsOverviewSection } from './accounts-overview-section';
import { CardBillsSection } from './card-bills-section';
import { SetupChecklist } from './setup-checklist';
import { FreeBalanceSection } from '@/components/cards/free-balance-section';

const DashboardPage = () => {
  const { push } = useRouter();
  const { data, loading, retry } = useDashboardAction();
  // Estável durante a vida da página: new Date() no render quebraria a pureza.
  const [today] = useState(() => new Date());
  const { forecast, accounts, subs, cmp, recentTransactions, chartSeries, stats, cardBills } = data;
  const {
    isPostingOverview,
    forecastLoading,
    forecastError,
    accountsLoading,
    accountsError,
    cardBillsLoading,
    cardBillsError,
  } = loading;

  const alerts: DashboardAlert[] = [];
  if (subs && subs.count > 0) {
    alerts.push({
      key: 'subs',
      Icon: RefreshCcw,
      iconClassName: 'text-primary-strong',
      text: `${subs.count} ${subs.count === 1 ? 'possível assinatura' : 'possíveis assinaturas'}${subs.topTitle ? ` · maior: ${subs.topTitle}` : ''}`,
    });
  }
  if (cmp && cmp.deltaPct != null && cmp.signal !== 'stable') {
    const isAbove = cmp.deltaPct > 0;
    alerts.push({
      key: 'cmp',
      Icon: isAbove ? TrendingUp : TrendingDown,
      iconClassName: isAbove ? 'text-expense-strong' : 'text-income-strong',
      text: `Gastos ${Math.abs(cmp.deltaPct).toFixed(0)}% ${isAbove ? 'acima' : 'abaixo'} da média`,
      description: 'Dos períodos anteriores com lançamentos',
    });
  }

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
        className="grid size-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_auto_auto] gap-3 overflow-y-auto p-3 pb-28 md:grid-rows-[auto_auto_auto_minmax(24rem,1fr)] md:px-5 md:pt-4 tablet:pb-4"
        itemClassNames={['min-w-0 tablet:-mb-3', 'min-w-0', 'min-w-0', 'md:min-h-0']}
      >
        <PeriodRow />
        <StaggeredFade className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <FreeBalanceSection
            forecast={forecast}
            accounts={accounts}
            accountsLoading={accountsLoading}
            accountsError={accountsError}
            today={today}
            loading={forecastLoading}
            error={forecastError}
            onRetry={retry.forecast}
          />
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
            <div className="grid grid-cols-2 gap-3">
              {DASHBOARD_STATS_CONFIG.map((stat) => {
                let value = 0;
                const indicatorValue = stats?.[stat.indicator];
                if (indicatorValue != null) value = indicatorValue;
                return (
                  <BaseStats
                    key={stat.indicator}
                    name={stat.name}
                    value={value}
                    Icon={stat.icon}
                    description={stat.description}
                    isMonetary={stat.isMonetary}
                    variant={stat.variant}
                    loading={isPostingOverview}
                  />
                );
              })}
            </div>
            {/* Assinaturas e comparativo viram alertas de uma linha, só quando há algo a dizer. */}
            {alerts.length > 0 && (
              <ul className="grid gap-2" aria-label="Alertas">
                {alerts.map((alert) => (
                  <li key={alert.key}>
                    <button
                      type="button"
                      onClick={() => push(ROUTES.INSIGHTS)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left hover:bg-muted"
                    >
                      <alert.Icon
                        className={cn('size-5 shrink-0', alert.iconClassName)}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">{alert.text}</span>
                        {alert.description && (
                          <span className="block text-[13px] text-muted-foreground">
                            {alert.description}
                          </span>
                        )}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </StaggeredFade>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <SetupChecklist />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
            <CardBillsSection
              data={cardBills}
              loading={cardBillsLoading}
              error={cardBillsError}
              onRetry={retry.cardBills}
            />
            <AccountsOverviewSection cardBills={cardBills} />
          </div>
        </div>
        <StaggeredFade
          className="grid grid-cols-1 md:grid-cols-3 md:grid-rows-1 gap-3 w-full md:h-full min-h-0"
          itemClassNames={['min-h-0', 'md:col-span-2 min-h-0']}
        >
          <BaseCard
            title="Transações recentes"
            className="size-full"
            headerAction={
              <Link
                href={ROUTES.TRANSACTIONS}
                className="text-sm font-medium text-primary-strong underline-offset-2 hover:underline"
              >
                Ver todas
                <span aria-hidden> →</span>
              </Link>
            }
          >
            <StaggeredFade className="space-y-1">
              {isPostingOverview ? (
                <div className="flex min-h-[140px] flex-col items-center justify-center py-6 text-center">
                  <Loader2
                    className="mb-2 size-10 animate-spin text-muted-foreground/50"
                    aria-hidden
                  />
                  <p className="text-sm text-muted-foreground">Carregando transações…</p>
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="flex min-h-[140px] flex-col items-center justify-center py-6 text-center">
                  <Receipt className="mb-2 size-12 text-muted-foreground/50" aria-hidden />
                  <p className="text-sm text-muted-foreground">Nenhuma transação neste período.</p>
                </div>
              ) : (
                recentTransactions.map((transaction: RecentTransactionItem) => (
                  <TransactionItem key={transaction.id} {...transaction} />
                ))
              )}
            </StaggeredFade>
          </BaseCard>
          <BaseCard
            title="Entradas e saídas por categoria"
            className="size-full min-h-80 md:min-h-0"
            contentClassName="size-full"
          >
            <MonthlyHistoryChart data={chartSeries} isLoading={isPostingOverview} />
          </BaseCard>
        </StaggeredFade>
      </StaggeredFade>
    </Fade>
  );
};

export default DashboardPage;
