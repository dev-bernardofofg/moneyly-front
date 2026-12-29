'use client';

import { useElementSize } from '@/hooks/use-element-size';
import { categoryStyle } from '@/lib/category-style';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICategorySegmentProps } from '@/types/routes-categories.type';
import { EyeOff } from 'lucide-react';
import { segmentContent, segmentFill } from './category-strip.helpers';
import {
  CATEGORY_SEGMENT_KIND,
  CHOSEN_CLASS,
  HIDDEN_SEGMENT_COLOR,
  STRIPED_BACKGROUND,
} from './category.constant';

export const CategorySegment = ({ segment, isSelected, onSelect }: ICategorySegmentProps) => {
  const [ref, size] = useElementSize<HTMLElement>();
  const { id, name, amount, kind } = segment;
  let width = 0;
  if (size) width = size.width;
  const { hasIcon, text } = segmentContent(segment, width);

  let { Icon, color } = categoryStyle(name);
  if (kind === CATEGORY_SEGMENT_KIND.hidden) {
    Icon = EyeOff;
    color = HIDDEN_SEGMENT_COLOR;
  }
  const style: React.CSSProperties = { flex: `${amount} 1 0` };
  if (kind === CATEGORY_SEGMENT_KIND.undetailed) style.backgroundImage = STRIPED_BACKGROUND;
  if (kind !== CATEGORY_SEGMENT_KIND.undetailed) style.backgroundColor = segmentFill(color);

  const shared = {
    ref,
    style,
    title: `${name} ${FN_UTILS_NUMBERS.formatCurrency(amount)}`,
    className: cn(
      'flex min-w-2 items-center justify-center gap-1.5 overflow-hidden rounded-lg text-[13px] font-semibold whitespace-nowrap text-foreground',
      isSelected && CHOSEN_CLASS
    ),
  };
  const content = (
    <>
      {hasIcon && <Icon className="size-4 shrink-0" />}
      {text && <span>{text}</span>}
    </>
  );

  if (kind === CATEGORY_SEGMENT_KIND.hidden) return <span {...shared}>{content}</span>;
  return (
    <button
      {...shared}
      type="button"
      tabIndex={-1}
      // A barra é escondida do leitor de tela: o foco não pode parar nela.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(id)}
      className={cn(shared.className, 'cursor-pointer')}
    >
      {content}
    </button>
  );
};
