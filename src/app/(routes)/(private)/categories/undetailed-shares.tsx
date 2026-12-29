import { cn } from '@/lib/utils';
import type { IUndetailedSharesProps } from '@/types/routes-categories.type';
import {
  MISSING_WORDS,
  POSTED_WORDS,
  STRIPED_BACKGROUND,
  SHARE_NUMBER_CLASS,
  SHARE_STRIP_CLASS,
} from './category.constant';

export const UndetailedShares = ({ undetailed }: IUndetailedSharesProps) => {
  const { missingPct, postedPct } = undetailed;

  return (
    <span className="flex min-h-12 flex-1 flex-col gap-1 [container-type:size]">
      <span
        className={SHARE_STRIP_CLASS}
        style={{ flex: `${missingPct} 1 0`, backgroundImage: STRIPED_BACKGROUND }}
      >
        <span className="flex items-baseline gap-2 text-[13px] leading-none whitespace-nowrap">
          <strong className={SHARE_NUMBER_CLASS}>{`${missingPct}%`}</strong>
          <span>{MISSING_WORDS}</span>
        </span>
      </span>
      {postedPct > 0 && (
        <span
          className={cn(SHARE_STRIP_CLASS, 'bg-primary/20')}
          style={{ flex: `${postedPct} 1 0` }}
        >
          <span className="flex items-baseline gap-2 text-[13px] leading-none whitespace-nowrap">
            <strong className={SHARE_NUMBER_CLASS}>{`${postedPct}%`}</strong>
            <span>{POSTED_WORDS}</span>
          </span>
        </span>
      )}
    </span>
  );
};
