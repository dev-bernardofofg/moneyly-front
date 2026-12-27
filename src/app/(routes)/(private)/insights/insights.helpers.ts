import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { ICompositionSegment, InsightCategory } from '@/types/routes-insights.type';

/**
 * Para onde vai o dinheiro até o próximo salário (contas + outras entradas): o que ainda está
 * livre e o que já tem destino. Soma exata do Saldo Livre: livre + recorrentes + faturas = dinheiro.
 * Cores fixas por papel (nunca pela posição), na ordem da paleta categórica.
 */
export const freeBalanceComposition = (forecast: ForecastResponse) => {
  const { total, components } = forecast.freeBalance;
  const committed: ICompositionSegment[] = [
    {
      key: 'recurring',
      label: 'Contas recorrentes',
      value: components.recurringExpense,
      color: 'var(--series-3)',
    },
    {
      key: 'cards',
      label: 'Faturas de cartão',
      value: components.cardBills,
      color: 'var(--series-2)',
    },
  ];
  const committedTotal = committed.reduce((sum, segment) => sum + segment.value, 0);
  const free = Math.max(0, total);

  return {
    periodMoney: total + committedTotal,
    // Base da barra: com Saldo Livre negativo, o comprometido passa do dinheiro disponível.
    base: free + committedTotal,
    shortfall: total < 0 ? -total : 0,
    segments: [
      { key: 'free', label: 'Livre para gastar', value: free, color: 'hsl(var(--primary-strong))' },
      ...committed,
    ].filter((segment) => segment.value > 0) as ICompositionSegment[],
  };
};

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
