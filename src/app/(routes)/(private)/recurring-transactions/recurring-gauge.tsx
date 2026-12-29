import { GAUGE_STROKE_WIDTH, GAUGE_VIEW_BOX } from '@/components/cards/free-balance-gauge.constant';
import { buildGaugeTicks } from '@/components/cards/free-balance-gauge.helpers';
import { Section } from '@/components/cards/section';
import { UNAVAILABLE_AMOUNT } from '@/constants/card-bills.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IRecurringGaugeProps } from '@/types/routes-recurring-transactions.type';
import { GAUGE_WORDS } from './recurring-transaction.constant';

export const RecurringGauge = ({ totals, isPartial }: IRecurringGaugeProps) => {
  const { income, expense, left, pct } = totals;
  const money = FN_UTILS_NUMBERS.formatCurrency;

  let fill = 0;
  if (pct !== null) fill = Math.min(pct / 100, 1);

  let leftWord: string = GAUGE_WORDS.left;
  if (left < 0) leftWord = GAUGE_WORDS.missing;

  return (
    <Section title={GAUGE_WORDS.title}>
      <div className="flex items-center gap-4">
        <div className="relative w-28 shrink-0">
          <svg viewBox={GAUGE_VIEW_BOX} aria-hidden className="block h-auto w-full">
            {buildGaugeTicks(fill).map((tick) => (
              <line
                key={tick.index}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                strokeWidth={GAUGE_STROKE_WIDTH}
                strokeLinecap="round"
                data-filled={tick.filled}
                className={tick.filled ? 'stroke-primary-strong' : 'stroke-muted-foreground/30'}
              />
            ))}
          </svg>
          {/* 55,5% é o centro do arco. */}
          <p className="absolute inset-x-0 top-[55.5%] -translate-y-1/2 text-center text-xl font-bold tabular-nums">
            {pct === null ? (
              UNAVAILABLE_AMOUNT
            ) : (
              <>
                {pct}%<span className="sr-only"> {GAUGE_WORDS.committed}</span>
              </>
            )}
          </p>
        </div>

        <div className="min-w-0 tabular-nums">
          <p className="truncate text-2xl font-bold">{money(expense)}</p>
          {pct === null ? (
            <p className="text-sm text-muted-foreground">{GAUGE_WORDS.noIncome}</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {GAUGE_WORDS.income} <span className="text-income-strong">{money(income)}</span>
              </p>
              <p className={cn('text-sm text-muted-foreground', left < 0 && 'text-expense-strong')}>
                {leftWord} {money(Math.abs(left))}
              </p>
            </>
          )}
        </div>
      </div>
      {isPartial && <p className="mt-2 text-xs text-muted-foreground">{GAUGE_WORDS.partial}</p>}
    </Section>
  );
};
