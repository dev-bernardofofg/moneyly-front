import type { CardBills } from '@/api/generated/types/CardBills';
import type { ICardOption, ICardTile } from '@/types/routes-card-bills.type';

export class CardBillsMapper {
  static toTiles(cards: ICardOption[], bills: CardBills['bills'] | undefined): ICardTile[] {
    return cards.map(({ id, name }) => {
      const tile: ICardTile = { id, name, bill: null };
      if (!bills) return tile;
      const owed = bills.find((bill) => bill.accountId === id);
      if (owed) tile.bill = owed;
      return tile;
    });
  }
}
