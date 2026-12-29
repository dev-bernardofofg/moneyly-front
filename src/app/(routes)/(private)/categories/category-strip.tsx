import { Skeleton } from '@/components/ui/skeleton';
import type { ICategoryStripProps } from '@/types/routes-categories.type';
import { CategorySegment } from './category-segment';
import { CategoryStripTotal } from './category-strip-total';
import { segmentsSentence } from './category-strip.helpers';
import { EARNED_LABEL, NOTHING_SPENT_LABEL, SPENT_LABEL, SUMMARY_LABEL } from './category.constant';

export const CategoryStrip = ({
  summary,
  segments,
  selectedId,
  periodId,
  isLoading,
  onSelect,
}: ICategoryStripProps) => {
  let spent: number | null = null;
  let earned: number | null = null;
  if (summary) {
    spent = summary.spent;
    earned = summary.earned;
  }

  let bar: React.ReactNode = null;
  if (isLoading) bar = <Skeleton className="h-[52px] w-full" />;
  if (summary && segments.length === 0) {
    bar = (
      <p className="flex h-[52px] items-center justify-center rounded-lg border border-dashed border-input text-sm text-muted-foreground">
        {NOTHING_SPENT_LABEL}
      </p>
    );
  }
  if (segments.length > 0) {
    bar = (
      <>
        <p className="sr-only">{segmentsSentence(segments)}</p>
        <div aria-hidden className="flex h-[52px] gap-[3px]">
          {segments.map((segment) => (
            <CategorySegment
              key={segment.id}
              segment={segment}
              isSelected={segment.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <section
      aria-label={SUMMARY_LABEL}
      className="glass flex shrink-0 items-center gap-[22px] rounded-[18px] border px-[18px] py-3.5 max-tablet:flex-wrap max-tablet:gap-x-6 max-tablet:gap-y-3 max-tablet:px-3.5"
    >
      <CategoryStripTotal
        label={SPENT_LABEL}
        value={spent}
        flow="expense"
        isLoading={isLoading}
        periodId={periodId}
      />
      <CategoryStripTotal
        label={EARNED_LABEL}
        value={earned}
        flow="income"
        isLoading={isLoading}
        periodId={periodId}
      />
      {bar && <div className="min-w-0 flex-1 max-tablet:basis-full">{bar}</div>}
    </section>
  );
};
