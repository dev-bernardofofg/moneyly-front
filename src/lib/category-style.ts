import { CATEGORY_STYLES, DEFAULT_CATEGORY_STYLE } from '@/constants/category-style.constant';
import type { ICategoryStyle } from '@/types/lib.type';

export const categoryStyle = (name: string): ICategoryStyle => {
  const style = CATEGORY_STYLES.get(name);
  if (!style) return DEFAULT_CATEGORY_STYLE;
  return style;
};
