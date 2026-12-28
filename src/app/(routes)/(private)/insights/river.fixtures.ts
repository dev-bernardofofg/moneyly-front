import type { IRiver, IRiverPeriod, IRiverSeries } from '@/types/routes-insights.type';

// Dados inventados, só para os testes do rio.
export const riverPeriod = (month: string, extra: Partial<IRiverPeriod> = {}): IRiverPeriod => ({
  id: month,
  name: month,
  total: 100000,
  isOpen: false,
  status: null,
  dataThrough: null,
  ...extra,
});

export const riverSeries = (
  id: string,
  amounts: number[],
  extra: Partial<IRiverSeries> = {}
): IRiverSeries => ({
  id,
  name: `Categoria ${id}`,
  color: 'var(--series-1)',
  amounts,
  categoryIds: [id],
  ...extra,
});

export const riverWith = (periods: IRiverPeriod[], extra: Partial<IRiver> = {}): IRiver => ({
  periods,
  series: [],
  undetailed: periods.map(() => 0),
  upcoming: periods.map(() => 0),
  ...extra,
});
