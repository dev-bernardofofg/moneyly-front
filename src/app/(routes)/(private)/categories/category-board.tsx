'use client';

import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { ICategoryViewProps } from '@/types/routes-categories.type';
import { ReceiptText } from 'lucide-react';
import Link from 'next/link';
import { CHECK_IN_LABEL } from '../insights/insights.constant';
import { CategoryCards } from './category-cards';
import { useCategoryFocus } from './category-focus.action';
import { CategoryShelf } from './category-shelf';
import { CategoryStrip } from './category-strip';
import { CATEGORY_COLUMN_CLASS, GRID_LABEL, NOTHING_POSTED_TITLE } from './category.constant';

export const CategoryBoard = ({ view }: ICategoryViewProps) => {
  const { groups, undetailed, selectedId, periodId, valuesLoading, hasIncomeSkeleton } = view;
  const trackFocus = useCategoryFocus();
  const hasCards = groups.cards.length > 0 || undetailed !== null || hasIncomeSkeleton;
  const isEmpty = !hasCards && view.period !== null;

  return (
    <div
      role="region"
      aria-label={GRID_LABEL}
      aria-busy={view.isStale}
      onFocus={trackFocus}
      className={cn(
        CATEGORY_COLUMN_CLASS,
        'transition-opacity duration-200 motion-reduce:transition-none',
        view.isStale && 'opacity-60'
      )}
    >
      <CategoryStrip
        summary={view.summary}
        segments={view.segments}
        selectedId={selectedId}
        periodId={periodId}
        isLoading={valuesLoading}
        onSelect={view.select}
      />
      {hasCards && (
        <CategoryCards
          cards={groups.cards}
          undetailed={undetailed}
          selectedId={selectedId}
          periodId={periodId}
          loading={view}
          hasIncomeSkeleton={hasIncomeSkeleton}
          onSelect={view.select}
        />
      )}
      {isEmpty && (
        <EmptyState Icon={ReceiptText} title={NOTHING_POSTED_TITLE} className="shrink-0 grow">
          <Button asChild className="h-11 md:h-9">
            <Link href={ROUTES.CHECK_IN}>{CHECK_IN_LABEL}</Link>
          </Button>
        </EmptyState>
      )}
      <CategoryShelf
        tiles={groups.shelf}
        selectedId={selectedId}
        periodId={periodId}
        loading={view}
        isUnknown={view.valuesError || valuesLoading}
        onSelect={view.select}
        hidden={{
          hidden: view.hidden,
          hasError: view.hiddenError,
          spentById: view.spentById,
          onRetry: view.retry,
        }}
      />
    </div>
  );
};
