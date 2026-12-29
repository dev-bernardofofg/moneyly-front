import type { ICategoryColumn, ICategoryTile } from '@/types/routes-categories.type';

// Dados inventados, só para os testes dos blocos e do painel.
export const categoryColumns: ICategoryColumn[] = [
  { periodId: 'p10', month: 'outubro', amount: 35000, isSelected: false },
  { periodId: 'p11', month: 'novembro', amount: 52000, isSelected: false },
  { periodId: 'p12', month: 'dezembro', amount: 61000, isSelected: true },
];

export const categoryTile = (extra: Partial<ICategoryTile> = {}): ICategoryTile => ({
  id: 'fun',
  name: 'Lazer',
  isOwn: false,
  kind: 'expense',
  amount: 61000,
  otherAmount: 0,
  average: 40000,
  deltaPct: 52.5,
  columns: categoryColumns,
  ...extra,
});
