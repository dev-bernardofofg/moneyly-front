import { DeltaPill } from '@/components/cards/delta-pill';
import { FreeBalanceGauge } from '@/components/cards/free-balance-gauge';
import { GAUGE_LONG_AMOUNT_LENGTH } from '@/components/cards/free-balance-gauge.constant';
import { SwapFade } from '@/components/motions/swap-fade';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IOvertimeGaugePanelProps } from '@/types/routes-overtime.type';
import { formatHoursLong } from './overtime-report.helpers';
import { formatHoursShort } from './overtime.helpers';
import { MINUTES_PER_HOUR } from './overtime.constant';

export const OvertimeGaugePanel = ({
  swapKey,
  amount,
  minutes,
  days,
  summary,
  comparison,
  children,
}: IOvertimeGaugePanelProps) => {
  const amountText = FN_UTILS_NUMBERS.formatCurrency(amount);
  let textSize = 'text-[10cqw]';
  if (amountText.length >= GAUGE_LONG_AMOUNT_LENGTH) textSize = 'text-[8.5cqw]';
  let daysWord = 'dias';
  if (days === 1) daysWord = 'dia';
  const inDays = `em ${days} ${daysWord}`;
  let label = `${amountText}, ${formatHoursLong(minutes / MINUTES_PER_HOUR)} ${inDays}`;
  if (summary.caption) label = `${label}, ${summary.caption}`;

  return (
    <section
      aria-label="Total do mês"
      className="group/gauge glass flex h-full min-w-0 flex-col gap-1.5 rounded-2xl border px-4 py-3"
    >
      <SwapFade swapKey={swapKey} className="flex flex-col items-center gap-1 text-center">
        {/* Com os blocos de empresa o medidor encolhe, para o pagamento caber no painel. */}
        <div className="flex w-full max-w-[210px] justify-center group-has-[[data-company-blocks]]/gauge:max-w-[172px] max-tablet:max-w-[200px] max-tablet:group-has-[[data-company-blocks]]/gauge:max-w-[200px]">
          <FreeBalanceGauge fill={summary.fill} label={label}>
            {/* leading-none depois do tamanho: antes dele o tailwind-merge descarta. */}
            <p
              className={cn(
                'font-semibold tracking-[-0.02em] text-foreground tabular-nums',
                textSize,
                'leading-none'
              )}
            >
              {amountText}
            </p>
            <p className="text-[length:clamp(12px,6.2cqw,15px)] whitespace-nowrap text-muted-foreground tabular-nums">
              {`${formatHoursShort(minutes)} ${inDays}`}
            </p>
          </FreeBalanceGauge>
        </div>
        {summary.caption && <p className="text-xs text-muted-foreground">{summary.caption}</p>}
        {comparison.pill && <DeltaPill pill={comparison.pill} />}
        {comparison.note && <p className="text-xs text-muted-foreground">{comparison.note}</p>}
      </SwapFade>
      {children}
    </section>
  );
};
