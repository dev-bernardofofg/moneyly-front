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
import { WalletCards } from 'lucide-react';
import Link from 'next/link';
import { BlockError } from '@/components/states/block-error';
import { describeFreshness } from './account-freshness.helpers';
import {
  buildFreeBalanceStats,
  daysUntilNextPayment,
  describeDaysLeft,
  describePerDay,
} from './free-balance-section.helpers';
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
        className="flex size-full flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6"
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
  const perDay = describePerDay(freeBalance.total, daysUntilNextPayment(freeBalance.until, today));
  const daysLabel = describeDaysLeft(freeBalance.until, today);

  return (
    <section className="flex size-full flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6">
      <p className="text-sm text-muted-foreground">
        Saldo Livre · confiança {confidenceLabel[freeBalance.confidence]}
      </p>
      <p
        className={cn(
          'font-semibold leading-none tracking-[-0.02em] tabular-nums',
          compact ? 'text-[44px]' : 'text-[44px] md:text-[64px]',
          isNegative ? 'text-expense-strong' : 'text-foreground'
        )}
      >
        {money(freeBalance.total)}
      </p>
      <p className="text-[15px]">
        livre para gastar até {FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM')}
        {daysLabel && ` · ${daysLabel}`}
        {!compact && perDay && ` · ≈\u00A0${money(perDay)} por dia`}
      </p>

      {compact ? (
        <dl className="divide-y divide-border rounded-xl border border-border bg-card">
          {buildFreeBalanceStats(freeBalance, today).map((stat) => (
            <div key={stat.key} className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[13px] text-muted-foreground">{stat.label}</dt>
              <dd className="text-right">
                {stat.value && <span className="font-semibold tabular-nums">{stat.value}</span>}
                {stat.action && (
                  <Link
                    href={stat.action.href}
                    className="text-sm font-medium text-primary-strong underline-offset-2 hover:underline"
                  >
                    {stat.action.label}
                  </Link>
                )}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <>
          {accountsLoading ? (
            <Skeleton className="h-5 w-56" aria-label="Carregando contas" />
          ) : accountsError ? (
            <p role="alert" className="text-sm text-muted-foreground">
              Não foi possível carregar as contas.
            </p>
          ) : (
            accounts && (
              <p className="text-sm text-muted-foreground">{describeFreshness(accounts, today)}</p>
            )
          )}
          {!freeBalance.nextPayment && (
            <p className="text-sm text-muted-foreground">
              Sem salário cadastrado, a previsão é menos confiável.{' '}
              <Link
                href={ROUTES.RECURRING_TRANSACTIONS}
                className="font-medium text-primary-strong underline-offset-2 hover:underline"
              >
                Cadastrar salário
              </Link>
            </p>
          )}
        </>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
        {!compact && (
          <>
            <Link
              href={ROUTES.CHECK_IN}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-11 flex-1 text-[15px] sm:h-10 sm:flex-none'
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
                  className="h-11 flex-1 text-[15px] sm:h-10 sm:flex-none"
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
          className="inline-flex min-h-6 w-full items-center justify-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline sm:ml-auto sm:w-auto"
        >
          Ver como é calculado
        </Link>
      </div>
    </section>
  );
};
