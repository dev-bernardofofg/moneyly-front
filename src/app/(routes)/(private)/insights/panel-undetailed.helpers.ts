import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { CardBills } from '@/api/generated/types/CardBills';
import { undetailedOf } from '@/lib/card-bill';
import { FN_UTILS_DATE } from '@/lib/date';
import type { IUndetailedCard, IUndetailedCardsProps } from '@/types/routes-insights.type';

// A fatura devida do período atual pode fechar em outro: só as que fecham dentro deste.
const closesIn = (
  closingDate: string | null,
  { startDate, endDate }: FinancialInsights['period']
): boolean => {
  if (!closingDate) return false;
  const day = FN_UTILS_DATE.businessDay(closingDate);
  return day >= FN_UTILS_DATE.businessDay(startDate) && day < FN_UTILS_DATE.businessDay(endDate);
};

// Vazio quando as partes não fecham com o bloco: melhor só o total que uma divisão errada.
export const undetailedCards = (
  bills: CardBills['bills'],
  { period, total }: IUndetailedCardsProps
): IUndetailedCard[] => {
  // Duas faturas do mesmo cartão no período viram uma linha só.
  const byCard = new Map<string, IUndetailedCard>();
  for (const bill of bills.filter((item) => closesIn(item.closingDate, period))) {
    const { accountId, name } = bill;
    const card = { accountId, name, amount: undetailedOf(bill) };
    if (card.amount <= 0) continue;
    const known = byCard.get(accountId);
    if (known) card.amount += known.amount;
    byCard.set(accountId, card);
  }
  const cards = [...byCard.values()];
  const sum = cards.reduce((rest, card) => rest + card.amount, 0);
  if (sum !== total) return [];
  return cards;
};
