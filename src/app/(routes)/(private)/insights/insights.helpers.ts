import type { InsightCategory } from '@/types/routes-insights.type';

const MAX_CATEGORIES = 6;

/** As maiores categorias e o resto somado em "Outras", para a lista não virar um extrato. */
export const foldCategories = (categories: InsightCategory[]) => {
  if (categories.length <= MAX_CATEGORIES + 1) return { top: categories, other: null };
  const rest = categories.slice(MAX_CATEGORIES);
  return {
    top: categories.slice(0, MAX_CATEGORIES),
    other: {
      count: rest.length,
      amount: rest.reduce((sum, category) => sum + category.amount, 0),
      share: Number(rest.reduce((sum, category) => sum + category.share, 0).toFixed(1)),
    },
  };
};

const MIN_AVERAGE_FOR_ALERT = 1000; // R$ 10: abaixo disso, variação percentual é ruído.

/** Categorias que subiram de verdade contra a média: o que vale a pena olhar primeiro. */
export const risingCategories = (categories: InsightCategory[]) =>
  categories
    .filter((category) => {
      let average = 0;
      if (category.averageAmount != null) average = category.averageAmount;
      return category.signal === 'up' && average >= MIN_AVERAGE_FOR_ALERT;
    })
    .sort((a, b) => {
      let averageA = 0;
      if (a.averageAmount != null) averageA = a.averageAmount;
      let averageB = 0;
      if (b.averageAmount != null) averageB = b.averageAmount;
      return b.amount - averageB - (a.amount - averageA);
    })
    .slice(0, 3);

export const formatPercent = (value: number) =>
  `${Math.abs(value).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`;
