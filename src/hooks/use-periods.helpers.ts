import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';

// Sem escolha, ou com um id que sumiu (desfazer um fechamento apaga período), vale o atual.
export const effectivePeriodId = (
  periods: FinancialPeriodSummary[],
  storedId: string | null
): string | null => {
  if (periods.length === 0 || periods.some((p) => p.id === storedId)) return storedId;
  const current = periods.find((p) => p.isCurrent);
  if (current != null) return current.id;
  return periods[0].id;
};

export const isPastPeriod = (periods: FinancialPeriodSummary[], periodId: string | null): boolean =>
  periods.some((p) => p.id === periodId && !p.isCurrent);
