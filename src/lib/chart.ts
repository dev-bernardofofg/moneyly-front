import {
  CENTS_IN_REAL,
  CHARACTER_WIDTH_RATIO,
  ELLIPSIS,
  SCALE_SEARCH_STEPS,
  SHORT_CURRENCY_PREFIX,
} from '@/constants/chart.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IScaleSearch } from '@/types/lib.type';

export const visibleAmount = (cents: number, compact: boolean): string => {
  // Abaixo de R$ 1 o valor curto arredonda para "R$ 0".
  if (compact && Math.abs(cents) >= CENTS_IN_REAL) {
    return `${SHORT_CURRENCY_PREFIX}${FN_UTILS_NUMBERS.shortAmount(cents)}`;
  }
  return FN_UTILS_NUMBERS.formatCurrency(cents);
};

export const estimateTextWidth = (
  text: string,
  fontSize: number,
  ratio = CHARACTER_WIDTH_RATIO
): number => text.length * fontSize * ratio;

export const charactersIn = (room: number, fontSize: number): number =>
  Math.floor(room / (fontSize * CHARACTER_WIDTH_RATIO));

export const cutText = (text: string, characters: number): string => {
  if (text.length <= characters) return text;
  return `${text.slice(0, characters - 1).trimEnd()}${ELLIPSIS}`;
};

// Busca binária da maior escala em que tudo cabe: os mínimos em px impedem a conta direta.
export const largestScale = ({ fits, ceiling }: IScaleSearch): number => {
  let scale = 0;
  let above = ceiling;
  for (let step = 0; step < SCALE_SEARCH_STEPS; step += 1) {
    const middle = (scale + above) / 2;
    if (fits(middle)) scale = middle;
    else above = middle;
  }
  return scale;
};
