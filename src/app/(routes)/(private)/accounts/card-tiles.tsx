import type { ICardTilesSectionProps } from '@/types/routes-accounts.type';
import { CARD_LIST_LABEL } from './accounts.constant';
import { CardTile } from './card-tile';

export const CardTiles = ({ cards, bills, ...tileProps }: ICardTilesSectionProps) => (
  <ul
    aria-label={CARD_LIST_LABEL}
    className="grid grid-cols-1 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]"
  >
    {cards.map((card) => (
      <CardTile
        key={card.id}
        card={card}
        bill={bills?.find((bill) => bill.accountId === card.id)}
        {...tileProps}
      />
    ))}
  </ul>
);
