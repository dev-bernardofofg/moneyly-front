import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { DeltaFlow, IDeltaPill, PreviousBalance } from '@/types/components-cards.type';
import { DELTA_AMOUNT_WORDS, MIN_DELTA_PCT } from './delta-pill.constant';

export const describeFlowDelta = (deltaPct: number | null, flow: DeltaFlow): IDeltaPill | null => {
  if (deltaPct === null || Math.abs(deltaPct) < MIN_DELTA_PCT) return null;

  const rose = deltaPct > 0;
  const isGood = rose === (flow === 'income');

  return {
    direction: rose ? 'up' : 'down',
    tone: isGood ? 'good' : 'bad',
    text: `${Math.abs(deltaPct).toFixed(0)}%`,
  };
};

export const describeBalanceDelta = (
  current: Pick<ForecastResponse['freeBalance'], 'total' | 'confidence'>,
  previous: PreviousBalance | null
): IDeltaPill | null => {
  if (!previous || current.confidence === 'low' || previous.confidence === 'low') return null;

  const diff = current.total - previous.total;
  // Com o anterior zerado a razão é Infinity: passa do mínimo e sai em reais.
  const changePct = (Math.abs(diff) / Math.abs(previous.total)) * 100;
  if (diff === 0 || changePct < MIN_DELTA_PCT) return null;

  const rose = diff > 0;
  const direction: IDeltaPill['direction'] = rose ? 'up' : 'down';
  let amount = `${FN_UTILS_NUMBERS.formatCurrency(Math.abs(diff))} ${DELTA_AMOUNT_WORDS[direction]}`;
  if (current.total > 0 && previous.total > 0) amount = `${changePct.toFixed(0)}%`;

  return {
    direction,
    tone: rose ? 'good' : 'bad',
    text: `${amount} que no período passado`,
  };
};
