import { Skeleton } from '@/components/ui/skeleton';
import type { IHiddenSummaryProps } from '@/types/routes-categories.type';
import { EyeOff } from 'lucide-react';
import {
  HIDDEN_LABEL,
  HIDDEN_SPENT_SUFFIX,
  NONE_HIDDEN_WORDS,
  SHOW_AGAIN_LABEL,
  UNAVAILABLE_AMOUNT,
  hiddenCountLabel,
} from './category.constant';
import { wholeMoney } from './category.helpers';

export const HiddenSummary = ({ hidden, hasError, spent }: IHiddenSummaryProps) => {
  const chip = (
    <span className="mb-1.5 flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
      <EyeOff aria-hidden className="size-4" />
    </span>
  );
  if (!hidden && !hasError) {
    return (
      <>
        {chip}
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-3.5 w-12" />
      </>
    );
  }

  let title = HIDDEN_LABEL;
  let note = UNAVAILABLE_AMOUNT;
  if (hidden) note = NONE_HIDDEN_WORDS;
  if (hidden && hidden.length > 0) {
    title = hiddenCountLabel(hidden.length);
    note = SHOW_AGAIN_LABEL;
    if (spent > 0) note = `${wholeMoney(spent)} ${HIDDEN_SPENT_SUFFIX}`;
  }

  return (
    <>
      {chip}
      <span className="max-w-full truncate text-[13.5px] font-medium">{title}</span>
      <span className="text-[11.5px] leading-tight text-muted-foreground">{note}</span>
    </>
  );
};
