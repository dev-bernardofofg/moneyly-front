import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IGaugeTick } from '@/types/components-cards.type';
import {
  GAUGE_ARC,
  GAUGE_CENTER,
  GAUGE_DECIMALS,
  GAUGE_RADIUS,
  GAUGE_TICKS,
} from './free-balance-gauge.constant';

export const gaugeFill = (
  balance: Pick<ForecastResponse['freeBalance'], 'total' | 'components'>
): number => {
  const base = balance.components.accountsBalance + balance.components.otherIncome;
  if (base <= 0) return 0;
  return Math.min(Math.max(balance.total / base, 0), 1);
};

export const describeGauge = (total: number, fill: number): string => {
  const label = `Saldo Livre: ${FN_UTILS_NUMBERS.formatCurrency(total)}`;
  const percent = Math.round(fill * 100);
  if (percent === 0) return label;
  return `${label}, ${percent}% do dinheiro ainda livre`;
};

// Servidor e navegador podem diferir na última casa do cosseno, e o React acusaria a diferença.
const coordinate = (value: number): number => Number(value.toFixed(GAUGE_DECIMALS));

export const buildGaugeTicks = (fill: number): IGaugeTick[] => {
  const filledTicks = Math.round(fill * GAUGE_TICKS);

  return Array.from({ length: GAUGE_TICKS }, (_, index) => {
    const degrees = GAUGE_ARC.start + (GAUGE_ARC.sweep * index) / (GAUGE_TICKS - 1);
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);

    return {
      index,
      filled: index < filledTicks,
      x1: coordinate(GAUGE_CENTER.x + GAUGE_RADIUS.inner * cos),
      y1: coordinate(GAUGE_CENTER.y + GAUGE_RADIUS.inner * sin),
      x2: coordinate(GAUGE_CENTER.x + GAUGE_RADIUS.outer * cos),
      y2: coordinate(GAUGE_CENTER.y + GAUGE_RADIUS.outer * sin),
    };
  });
};
