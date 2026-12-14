import { BlockError } from '@/components/states/block-error';
import { Section } from '@/components/cards/section';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type {
  BreakdownLineProps,
  CompositionBarProps,
  FreeBalanceBreakdownSectionProps,
} from '@/types/routes-insights.type';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ChevronDown, Info, WalletCards } from 'lucide-react';
import { buildFreeBalanceMessages } from './free-balance-messages';
import { freeBalanceComposition } from './insights.helpers';

const TITLE = 'Quanto ainda posso gastar';
const money = FN_UTILS_NUMBERS.formatCurrency;

const Line = ({ label, value, sign, note }: BreakdownLineProps) => {
  // Saldo realizado pode vir negativo: inverte o sinal em vez de exibir "+ -R$".
  const shownSign = value < 0 ? (sign === '+' ? '−' : '+') : sign;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          'ml-auto text-right font-medium tabular-nums',
          shownSign === '−' && 'text-expense-strong'
        )}
      >
        {shownSign} {money(Math.abs(value))}
      </span>
      {note && <span className="w-full text-xs text-muted-foreground">{note}</span>}
    </li>
  );
};

const CompositionBar = ({ forecast }: CompositionBarProps) => {
  const { periodMoney, base, shortfall, segments } = freeBalanceComposition(forecast);
  if (base <= 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {periodMoney > 0
          ? `Do dinheiro disponível até o próximo salário (${money(periodMoney)}), veja o que já tem destino:`
          : 'As contas e faturas já passam do dinheiro disponível:'}
      </p>
      {/* A legenda com valores é o rótulo (a cor nunca é a única pista). */}
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        {segments.map((segment) => (
          <span
            key={segment.key}
            className="h-full"
            style={{ width: `${(segment.value / base) * 100}%`, backgroundColor: segment.color }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-label="Destino do dinheiro">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
              aria-hidden
            />
            <span className="text-muted-foreground">{segment.label}</span>
            <span className="font-medium tabular-nums">{money(segment.value)}</span>
          </li>
        ))}
      </ul>
      {shortfall > 0 && (
        <p className="text-sm text-expense-strong">
          Faltam {money(shortfall)} para cobrir tudo até o próximo salário.
        </p>
      )}
    </div>
  );
};

export const FreeBalanceBreakdownSection = ({
  forecast,
  loading,
  error,
  onRetry,
}: FreeBalanceBreakdownSectionProps) => {
  if (loading) {
    return (
      <section
        className="flex flex-col gap-4 rounded-2xl border border-border bg-highlight p-6 md:p-7"
        aria-label="Carregando detalhamento do saldo livre"
      >
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-14 w-56" />
        <Skeleton className="h-3.5 w-full" />
      </section>
    );
  }

  if (error || !forecast) {
    return (
      <Section Icon={WalletCards} title={TITLE}>
        <BlockError message="Não foi possível detalhar o Saldo Livre." onRetry={onRetry} />
      </Section>
    );
  }

  const { freeBalance } = forecast;
  const { components, informedBills } = freeBalance;
  const messages = buildFreeBalanceMessages(forecast);
  let cardBillsNote = '';
  if (informedBills) {
    const informedOn = FN_UTILS_DATE.formatInBusinessTZ(informedBills.informedAt, 'dd/MM');
    cardBillsNote = `inclui ${money(informedBills.amount)} informados em ${informedOn}`;
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-highlight p-6 md:p-7">
      <span className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
        {TITLE}
      </span>
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p
            className={cn(
              'text-[44px] font-semibold leading-none tracking-[-0.02em] tabular-nums md:text-[56px]',
              freeBalance.total < 0 ? 'text-expense-strong' : 'text-foreground'
            )}
          >
            {money(freeBalance.total)}
          </p>
          <p className="text-[15px] text-muted-foreground">
            Livre para gastar hoje, até{' '}
            {FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM')}
          </p>
        </div>

        <CompositionBar forecast={forecast} />

        <ul className="space-y-2" aria-label="Explicações do Saldo Livre">
          {messages.map((message) => (
            <li key={message} className="flex gap-2 text-sm">
              <Info className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-hidden />
              <span>{message}</span>
            </li>
          ))}
        </ul>

        <details className="group">
          <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-sm font-medium">
            Ver o cálculo completo
            <ChevronDown
              className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="mt-3 rounded-xl border border-border bg-card p-3">
            <ul className="divide-y divide-border">
              <Line label="Saldo das contas" value={components.accountsBalance} sign="+" />
              <Line label="Outras entradas previstas" value={components.otherIncome} sign="+" />
              <Line
                label="Contas recorrentes a pagar"
                value={components.recurringExpense}
                sign="−"
              />
              <Line
                label="Faturas a pagar"
                value={components.cardBills}
                sign="−"
                note={cardBillsNote}
              />
            </ul>
            <div className="mt-2 flex items-center justify-between border-t-2 border-border pt-3">
              <span className="font-semibold">Saldo Livre</span>
              <span
                className={cn(
                  'font-bold tabular-nums',
                  freeBalance.total < 0 ? 'text-expense-strong' : 'text-foreground'
                )}
              >
                {money(freeBalance.total)}
              </span>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
};
