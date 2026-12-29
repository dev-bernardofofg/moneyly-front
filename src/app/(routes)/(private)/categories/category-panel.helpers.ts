import type { IRankedCategory } from '@/types/components-cards.type';
import type { IPlaceRowsInput } from '@/types/routes-categories.type';
import { UNPOSTED_INSTALLMENTS_LABEL } from '../insights/insights.constant';
import {
  CATEGORY_TILE_KIND,
  OTHER_PLACES_KEY,
  OTHER_PLACES_LABEL,
  PLACE_KEY_PREFIX,
  UNPOSTED_ROW_KEY,
} from './category.constant';

// Sem lista de lugares não há blocos: o painel mostra o gráfico no lugar.
export const placeRows = ({ tile, places, unposted }: IPlaceRowsInput): IRankedCategory[] => {
  const { kind, amount } = tile;
  if (kind !== CATEGORY_TILE_KIND.expense || amount === null || amount <= 0) return [];

  const rows: IRankedCategory[] = places
    .filter((place) => place.amount > 0)
    .map((place) => ({
      key: `${PLACE_KEY_PREFIX}${place.name}`,
      name: place.name,
      amount: place.amount,
    }));
  if (rows.length === 0) return [];

  let rest = amount - rows.reduce((sum, row) => sum + row.amount, 0);
  if (unposted > 0) {
    rows.push({ key: UNPOSTED_ROW_KEY, name: UNPOSTED_INSTALLMENTS_LABEL, amount: unposted });
    rest -= unposted;
  }
  if (rest > 0) rows.push({ key: OTHER_PLACES_KEY, name: OTHER_PLACES_LABEL, amount: rest });

  return rows.sort((a, b) => b.amount - a.amount);
};
