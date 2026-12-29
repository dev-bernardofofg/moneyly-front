import type { IUndetailedSharesProps } from '@/types/routes-categories.type';
import { MISSING_WORDS, POSTED_WORDS, STRIPED_BACKGROUND } from './category.constant';

export const UndetailedShares = ({ undetailed }: IUndetailedSharesProps) => {
  const { missingPct, postedPct } = undetailed;

  return (
    <span className="flex min-h-0 flex-1 flex-col gap-1">
      <span
        className="flex min-h-5 items-end overflow-hidden rounded-[10px] px-3 py-1"
        style={{ flex: `${missingPct} 1 0`, backgroundImage: STRIPED_BACKGROUND }}
      >
        <span className="flex items-baseline gap-2 text-[13px] whitespace-nowrap">
          <strong className="text-xl leading-none max-[1439px]:text-sm">{`${missingPct}%`}</strong>
          <span>{MISSING_WORDS}</span>
        </span>
      </span>
      {postedPct > 0 && (
        <span
          className="flex min-h-5 items-end overflow-hidden rounded-[10px] bg-primary/20 px-3 py-1"
          style={{ flex: `${postedPct} 1 0` }}
        >
          <span className="flex items-baseline gap-2 text-[13px] whitespace-nowrap">
            <strong className="text-xl leading-none max-[1439px]:text-sm">{`${postedPct}%`}</strong>
            <span>{POSTED_WORDS}</span>
          </span>
        </span>
      )}
    </span>
  );
};
