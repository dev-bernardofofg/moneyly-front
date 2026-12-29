import { Skeleton } from '@/components/ui/skeleton';
import type { IHiddenSummaryProps } from '@/types/routes-categories.type';
import { EyeOff } from 'lucide-react';
import { CategoryChip } from './category-chip';
import {
  HIDDEN_ICONS_LIMIT,
  HIDDEN_LABEL,
  HIDDEN_SPENT_SUFFIX,
  NONE_HIDDEN_WORDS,
  SHOW_AGAIN_LABEL,
  UNAVAILABLE_AMOUNT,
  hiddenCountLabel,
} from './category.constant';
import { wholeMoney } from './category.helpers';

export const HiddenSummary = ({ hidden, hasError, spent }: IHiddenSummaryProps) => {
  if (!hidden && !hasError) {
    return (
      <>
        <Skeleton className="size-6" />
        <Skeleton className="h-4 w-16" />
      </>
    );
  }

  let title = HIDDEN_LABEL;
  let note = UNAVAILABLE_AMOUNT;
  let icons: React.ReactNode = <EyeOff aria-hidden className="size-5 text-muted-foreground" />;
  if (hidden) note = NONE_HIDDEN_WORDS;
  if (hidden && hidden.length > 0) {
    title = hiddenCountLabel(hidden.length);
    note = SHOW_AGAIN_LABEL;
    if (spent > 0) note = `${wholeMoney(spent)} ${HIDDEN_SPENT_SUFFIX}`;
    icons = (
      <span className="flex gap-1">
        {hidden.slice(0, HIDDEN_ICONS_LIMIT).map((category) => (
          <CategoryChip key={category.id} name={category.name} />
        ))}
      </span>
    );
  }

  return (
    <>
      {icons}
      <span className="font-medium">{title}</span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </>
  );
};
