import { UNDETAILED_ID } from '@/constants/insights.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IChooseInput, ICategoryTile, IUndetailed } from '@/types/routes-categories.type';
import { UNDETAILED_NAME } from '../insights/insights.constant';
import {
  CATEGORY_TILE_KIND,
  MISSING_WORDS,
  NEVER_USED_WORDS,
  POSTED_WORDS,
  SEE_DETAIL_WORDS,
  STILL_AVERAGE_LABEL,
  STILL_WORDS,
  UNAVAILABLE_AMOUNT,
  UNPOSTED_BILL_WORDS,
} from './category.constant';
import { movedOnlyOtherSide, otherSideLabel, wholeMoney } from './category.helpers';

// A escolhida pela pessoa, se ainda está na tela; senão a primeira da ordem.
export const chooseTarget = ({
  keptId,
  groups,
  hasUndetailed,
  isAwaiting,
}: IChooseInput): string | null => {
  const ids = groups.cards.map((tile) => tile.id);
  if (hasUndetailed) ids.push(UNDETAILED_ID);
  ids.push(...groups.shelf.map((tile) => tile.id));
  if (keptId && ids.includes(keptId)) return keptId;
  // O cartão de entrada ainda vem: escolher da prateleira trocaria o painel sozinho depois.
  if (isAwaiting || ids.length === 0) return null;
  return ids[0]!;
};

// Segunda linha do bloco pequeno: a média, ou por que não há.
export const shelfNote = (tile: ICategoryTile): string => {
  const { kind, amount, average, otherAmount } = tile;
  if (amount === null) return UNAVAILABLE_AMOUNT;
  if (movedOnlyOtherSide(tile)) return `${otherSideLabel(kind)} ${wholeMoney(otherAmount)}`;
  if (average !== null) return `${STILL_AVERAGE_LABEL} ${wholeMoney(average)}`;
  if (kind === CATEGORY_TILE_KIND.unused) return NEVER_USED_WORDS;
  return STILL_WORDS;
};

export const describeUndetailed = ({ amount, missingPct, postedPct }: IUndetailed): string => {
  const parts = [
    `${UNDETAILED_NAME}: ${FN_UTILS_NUMBERS.formatCurrency(amount)}`,
    UNPOSTED_BILL_WORDS.toLowerCase(),
    `${missingPct}% ${MISSING_WORDS}`,
  ];
  if (postedPct > 0) parts.push(`${postedPct}% ${POSTED_WORDS}`);
  return `${parts.join(', ')}. ${SEE_DETAIL_WORDS}`;
};
