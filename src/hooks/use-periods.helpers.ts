import { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { Period } from '@/types/period.type';

export const toPeriod = (fp: FinancialPeriodSummary): Period => {
  let label = '';
  if (fp.label != null) label = fp.label;
  let transactionCount = 0;
  if (fp.transactionCount != null) transactionCount = fp.transactionCount;
  let isCurrent = false;
  if (fp.isCurrent != null) isCurrent = fp.isCurrent;

  return {
    id: fp.id,
    label,
    startDate: fp.startDate,
    endDate: fp.endDate,
    transactionCount,
    isCurrent,
  };
};

// Sem escolha, ou com um id que sumiu (desfazer um fechamento apaga período), vale o atual.
export const effectivePeriodId = (periods: Period[], storedId: string | null): string | null => {
  if (periods.length === 0 || periods.some((p) => p.id === storedId)) return storedId;
  const current = periods.find((p) => p.isCurrent);
  if (current != null) return current.id;
  return periods[0].id;
};
