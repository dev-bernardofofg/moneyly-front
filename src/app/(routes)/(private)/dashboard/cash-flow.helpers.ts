import type { ComparisonSummary, DashboardComparison } from '@/types/routes-dashboard.type';

export const describeComparison = (comparison?: DashboardComparison): ComparisonSummary | null => {
  if (!comparison || comparison.deltaPct == null || comparison.signal === 'stable') return null;

  const isAbove = comparison.deltaPct > 0;
  const pct = Math.abs(comparison.deltaPct).toFixed(0);
  return { text: `${pct}% ${isAbove ? 'acima' : 'abaixo'} da média`, isAbove };
};
