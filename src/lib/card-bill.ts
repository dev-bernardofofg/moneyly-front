import type { IUndetailedBill } from '@/types/lib.type';

// O que a fatura tem além das categorias: valor informado sem as compras.
export const undetailedOf = ({ total, categories }: IUndetailedBill): number =>
  categories.reduce((rest, category) => rest - category.amount, total);
