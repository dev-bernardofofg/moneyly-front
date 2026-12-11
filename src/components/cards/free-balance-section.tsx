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
import { daysUntilNextPayment, describePerDay } from './free-balance-section.helpers';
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
        className="flex flex-col gap-3.5 rounded-2xl border border-border bg-highlight p-6 md:p-7"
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
  const { nextPayment } = freeBalance;
  const isNegative = freeBalance.total < 0;
  const perDay = describePerDay(freeBalance.total, daysUntilNextPayment(freeBalance.until, today));

  return (
    <section className="flex flex-col gap-3.5 rounded-2xl border border-border bg-highlight p-6 md:p-7">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
          Saldo Livre
        </span>
        <span className="inline-flex h-6 items-center gap-1 rounded-full bg-card px-2.5 text-xs font-medium text-muted-foreground">
          <CircleGauge className="size-3.5" aria-hidden />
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
        {perDay && (
          <>
            {' · '}
            {perDay.daysLabel}
            {' · ≈ '}
            <span className="font-medium text-foreground tabular-nums">
              {money(perDay.perDay)}
            </span>{' '}
            por dia
          </>
        )}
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
            <p className="text-sm text-muted-foreground">{describeFreshness(accounts, today)}</p>
          )
        ))}

      <div className="mt-1 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 sm:grid sm:grid-cols-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
        {nextPayment && (
          <div className="sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:px-4 sm:py-3.5">
            <p className="text-xs text-muted-foreground sm:text-[13px]">Próximo pagamento</p>
            <p className="font-semibold tabular-nums sm:mt-1 sm:text-xl">
              {money(nextPayment.total)}
            </p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              salário {money(nextPayment.salary)} + horas {money(nextPayment.overtime)}
            </p>
          </div>
        )}
        <div className="text-right sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:px-4 sm:py-3.5 sm:text-left">
          <p className="text-xs text-muted-foreground sm:text-[13px]">Já comprometido depois</p>
          <p className="font-semibold tabular-nums sm:mt-1 sm:text-xl">
            {money(freeBalance.committedAfter)}
          </p>
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-2 sm:gap-2.5">
        {!compact && (
          <>
            <Link
              href={ROUTES.CHECK_IN}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-[46px] flex-1 rounded-xl text-[15px] sm:h-10 sm:flex-none sm:rounded-md'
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
                  className="h-[46px] flex-1 rounded-xl text-[15px] sm:h-10 sm:flex-none sm:rounded-md"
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
    </section>
  );
};
