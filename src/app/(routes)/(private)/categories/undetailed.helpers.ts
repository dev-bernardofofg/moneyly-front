import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { IUndetailed } from '@/types/routes-categories.type';
import { CARD_UNPOSTED_CATEGORY_ID } from '../insights/insights.constant';
import { categoryIn, chosenItem } from '../insights/panel-comparison.helpers';

export const undetailedShareOf = (insights: FinancialInsights): IUndetailed | null => {
  const item = chosenItem(insights);
  const bill = categoryIn(item, CARD_UNPOSTED_CATEGORY_ID);
  if (!item || !bill || bill.amount <= 0) return null;

  const { amount } = bill;
  const others = item.categories.filter((row) => row.categoryId !== CARD_UNPOSTED_CATEGORY_ID);
  const installments = others.reduce((sum, row) => sum + row.unposted, 0);
  if (installments <= 0) return { amount, missingPct: 100, postedPct: 0 };

  // Com parcela, nenhum dos dois lados pode aparecer como 0%.
  const share = Math.round((installments / (amount + installments)) * 100);
  const postedPct = Math.min(99, Math.max(1, share));
  return { amount, missingPct: 100 - postedPct, postedPct };
};
