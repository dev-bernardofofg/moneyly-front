import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IFreeBalanceBreakdownProps } from '@/types/components-cards.type';
import { cn } from '@/lib/utils';
import { ChevronDown, Info } from 'lucide-react';
import { FreeBalanceBreakdownLine } from './free-balance-breakdown-line';
import { buildFreeBalanceMessages } from './free-balance-breakdown.helpers';
import { FreeBalanceCompositionBar } from './free-balance-composition-bar';
import { GAUGE_LONG_AMOUNT_LENGTH } from './free-balance-gauge.constant';

export const FreeBalanceBreakdown = ({
  forecast,
  alwaysOpen = false,
}: IFreeBalanceBreakdownProps) => {
  const { freeBalance } = forecast;
  const { components, informedBills } = freeBalance;
  const messages = buildFreeBalanceMessages(forecast);
  let cardBillsNote = '';
  if (informedBills) {
    const informedOn = FN_UTILS_DATE.formatInBusinessTZ(informedBills.informedAt, 'dd/MM');
    cardBillsNote = `inclui ${FN_UTILS_NUMBERS.formatCurrency(informedBills.amount)} informados em ${informedOn}`;
  }
  const amountText = FN_UTILS_NUMBERS.formatCurrency(freeBalance.total);
  let amountSize = 'text-[44px]';
  if (amountText.length >= GAUGE_LONG_AMOUNT_LENGTH) amountSize = 'text-[min(44px,11cqw)]';
  const calculation = (
    <div className="rounded-xl border border-border bg-card p-3">
      <ul className="divide-y divide-border">
        <FreeBalanceBreakdownLine
          label="Saldo das contas"
          value={components.accountsBalance}
          sign="+"
        />
        <FreeBalanceBreakdownLine
          label="Outras entradas previstas"
          value={components.otherIncome}
          sign="+"
        />
        <FreeBalanceBreakdownLine
          label="Contas recorrentes a pagar"
          value={components.recurringExpense}
          sign="−"
        />
        <FreeBalanceBreakdownLine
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
            'font-semibold tabular-nums',
            freeBalance.total < 0 ? 'text-expense-strong' : 'text-foreground'
          )}
        >
          {FN_UTILS_NUMBERS.formatCurrency(freeBalance.total)}
        </span>
      </div>
    </div>
  );

  return (
    // Sem o @container, o valor (que não quebra) alarga o grid da janela e ela rola para o lado.
    <div className="@container space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p
          className={cn(
            amountSize,
            'font-semibold leading-none tracking-[-0.02em] tabular-nums md:text-[56px]',
            freeBalance.total < 0 ? 'text-expense-strong' : 'text-foreground'
          )}
        >
          {amountText}
        </p>
        <p className="text-[15px] text-muted-foreground">
          Livre para gastar hoje, até {FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM')}
        </p>
      </div>

      <FreeBalanceCompositionBar forecast={forecast} />

      <ul className="space-y-2" aria-label="Explicações do Saldo Livre">
        {messages.map((message) => (
          <li key={message} className="flex gap-2 text-sm">
            <Info className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-hidden />
            <span>{message}</span>
          </li>
        ))}
      </ul>

      {alwaysOpen ? (
        calculation
      ) : (
        <details className="group">
          <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-sm font-medium">
            Ver o cálculo completo
            <ChevronDown
              className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="mt-3">{calculation}</div>
        </details>
      )}
    </div>
  );
};
