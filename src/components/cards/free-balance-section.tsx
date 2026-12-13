import { Section } from '@/components/cards/section';
import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { CircleGauge, WalletCards } from 'lucide-react';
import Link from 'next/link';
import { BlockError } from '@/components/states/block-error';
import { describeFreshness } from './account-freshness.helpers';
import { FREE_BALANCE_STAT_COLUMNS } from './free-balance-section.constant';
import { buildFreeBalanceStats, describeDaysLeft } from './free-balance-section.helpers';
import type { FreeBalanceSectionProps } from '@/types/components-cards.type';

const confidenceLabel = {
  low: 'baixa',
  medium: 'média',
  high: 'alta',
} as const;

const money = FN_UTILS_NUMBERS.formatCurrency;

export const FreeBalanceSection = ({
  forecast,
  accounts,
  accountsLoading = false,
  accountsError = false,
  today,
  loading,
  error,
  onRetry,
  compact = false,
}: FreeBalanceSectionProps) => {
  if (loading) {
    return (
      <section
        className="flex flex-col gap-4 rounded-2xl border border-border bg-highlight p-6 md:p-7"
        aria-label="Carregando saldo livre"
      >
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-20 w-full" />
      </section>
    );
  }

  if (error || !forecast) {
    return (
      <Section Icon={WalletCards} title="Saldo Livre">
        <BlockError
          message="Não foi possível calcular quanto está livre para gastar."
          onRetry={onRetry}
        />
      </Section>
    );
  }

  const { freeBalance } = forecast;
  const isNegative = freeBalance.total < 0;
  const stats = buildFreeBalanceStats(freeBalance, today);
  const daysLabel = describeDaysLeft(freeBalance.until, today);

  return (
    <section className="@container rounded-2xl border border-border bg-highlight p-6 md:p-7">
      {/* Card largo (@3xl): valor e ações à esquerda, números à direita. Estreito: tudo empilhado. */}
      <div className="flex flex-col gap-4 @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @3xl:grid-rows-[auto_1fr] @3xl:gap-x-8">
        <div className="flex flex-col gap-4 @3xl:col-start-1 @3xl:row-start-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
              Saldo Livre
            </span>
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-card px-2.5 text-xs font-medium text-muted-foreground">
              <CircleGauge className="size-4" aria-hidden />
              Confiança {confidenceLabel[freeBalance.confidence]}
            </span>
          </div>
          <p
            className={cn(
              'font-semibold leading-none tracking-[-0.02em] tabular-nums',
              compact ? 'text-[44px]' : 'text-[44px] md:text-[64px]',
              isNegative ? 'text-expense-strong' : 'text-foreground'
            )}
          >
            {money(freeBalance.total)}
          </p>
          <p className="text-[15px] text-muted-foreground">
            livre para gastar até {FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM')}
            {daysLabel && ` · ${daysLabel}`}
          </p>
          {!compact &&
            (accountsLoading ? (
              <Skeleton className="h-5 w-56" aria-label="Carregando contas" />
            ) : accountsError ? (
              <p role="alert" className="text-sm text-muted-foreground">
                Não foi possível carregar as contas.
              </p>
            ) : (
              accounts && (
                <p className="text-sm text-muted-foreground">
                  {describeFreshness(accounts, today)}
                </p>
              )
            ))}
        </div>

        {/* Coluna estreita: lista com divisórias. Coluna larga (@lg): um bloco por número, lado a lado. */}
        <div className="@container @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 @3xl:self-center">
          <dl
            className={cn(
              'divide-y divide-border rounded-xl border border-border bg-card @lg:grid @lg:gap-3 @lg:divide-y-0 @lg:rounded-none @lg:border-0 @lg:bg-transparent',
              FREE_BALANCE_STAT_COLUMNS[stats.length]
            )}
          >
            {stats.map((stat) => (
              <div
                key={stat.key}
                className="flex items-center justify-between gap-3 px-4 py-3 @lg:block @lg:rounded-xl @lg:border @lg:border-border @lg:bg-card @lg:p-4"
              >
                <dt className="text-[13px] text-muted-foreground">{stat.label}</dt>
                <dd className="text-right @lg:mt-1 @lg:text-left">
                  {stat.value && (
                    <span className="font-semibold tabular-nums @lg:text-xl">{stat.value}</span>
                  )}
                  {stat.action && (
                    <Link
                      href={stat.action.href}
                      className="text-sm font-medium text-primary-strong underline-offset-2 hover:underline @lg:text-base"
                    >
                      {stat.action.label}
                    </Link>
                  )}
                  {stat.caption && (
                    <span className="hidden text-xs text-muted-foreground @lg:block">
                      {stat.caption}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-2 sm:gap-3 @3xl:col-start-1 @3xl:row-start-2 @3xl:mt-0 @3xl:self-end">
          {!compact && (
            <>
              <Link
                href={ROUTES.CHECK_IN}
                className={cn(
                  buttonVariants({ variant: 'default' }),
                  'h-11 flex-1 rounded-xl text-[15px] sm:h-10 sm:flex-none sm:rounded-md'
                )}
              >
                Fazer check-in
              </Link>
              <BaseDialog
                title="Registrar horas"
                description="Registre horas extras sem sair do início"
                trigger={
                  <BaseButton
                    variant="outline"
                    className="h-11 flex-1 rounded-xl text-[15px] sm:h-10 sm:flex-none sm:rounded-md"
                  >
                    Registrar horas
                  </BaseButton>
                }
              >
                <UpsertOvertimeForm />
              </BaseDialog>
            </>
          )}
          {/* O detalhamento (contas, entradas, recorrentes, faturas) mora em /insights. */}
          <Link
            href={ROUTES.INSIGHTS}
            className="w-full text-center text-sm font-medium text-primary-strong underline-offset-2 hover:underline sm:ml-auto sm:w-auto sm:text-left"
          >
            Ver como é calculado
            <span aria-hidden> →</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
