import type { CardBills } from '@/api/generated/types/CardBills';

export const limitUsedPct = (limit: CardBills['bills'][number]['limit']): number | null => {
  if (!limit || limit.total <= 0) return null;
  return Math.round((limit.used / limit.total) * 100);
};
