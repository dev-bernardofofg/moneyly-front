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
      <Section Icon={WalletCards} title="Saldo Livre">
        <div className="space-y-4" aria-label="Carregando saldo livre">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-20 w-full" />
        </div>
      </Section>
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
    <Section Icon={WalletCards} title="Saldo Livre">
      <div className="rounded-2xl bg-highlight p-6">
        <p
          className={cn(
            'font-semibold leading-none tracking-[-0.02em] tabular-nums',
            compact ? 'text-[44px]' : 'text-[44px] md:text-[64px]',
            isNegative ? 'text-expense-strong' : 'text-foreground'
          )}
        >
          {money(freeBalance.total)}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          até {FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM')}
        </p>
        {perDay && (
          <p className="mt-1 text-sm text-muted-foreground">
            ≈{' '}
            <span className="font-medium text-foreground tabular-nums">{money(perDay.perDay)}</span>{' '}
            por dia · {perDay.daysLabel}
          </p>
        )}
        {!compact &&
          (accountsLoading ? (
            <Skeleton className="mt-2 h-5 w-56" aria-label="Carregando contas" />
          ) : accountsError ? (
            <p role="alert" className="mt-2 text-sm text-muted-foreground">
              Não foi possível carregar as contas.
            </p>
          ) : (
            accounts && (
              <p className="mt-2 text-sm text-muted-foreground">
                {describeFreshness(accounts, today)}
              </p>
            )
          ))}

        <dl className="mt-4 space-y-1 text-sm">
          {nextPayment && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Próximo pagamento</dt>
              <dd className="text-right font-medium tabular-nums">
                salário {money(nextPayment.salary)} + horas {money(nextPayment.overtime)}
              </dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">Já comprometido depois</dt>
            <dd className="font-medium tabular-nums">{money(freeBalance.committedAfter)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CircleGauge className="size-4" aria-hidden />
            Confiança {confidenceLabel[freeBalance.confidence]}
          </span>
          {/* O detalhamento (contas, entradas, recorrentes, faturas) mora em /insights. */}
          <Link
            href={ROUTES.INSIGHTS}
            className="ml-auto font-medium text-primary-strong underline-offset-2 hover:underline"
          >
            Ver como é calculado
          </Link>
        </div>

        {!compact && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={ROUTES.CHECK_IN} className={buttonVariants({ variant: 'default' })}>
              Fazer check-in
            </Link>
            <BaseDialog
              title="Registrar horas"
              description="Registre horas extras sem sair do início"
              trigger={<BaseButton variant="outline">Registrar horas</BaseButton>}
            >
              <UpsertOvertimeForm />
            </BaseDialog>
          </div>
        )}
      </div>
    </Section>
  );
};
