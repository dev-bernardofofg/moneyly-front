'use client';

import { BlockError } from '@/components/states/block-error';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { ICategoryViewProps } from '@/types/routes-categories.type';
import { ReceiptText } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import { CHECK_IN_LABEL } from '../insights/insights.constant';
import { CategoryCards } from './category-cards';
import { useCategoryFocus } from './category-focus.action';
import { CategoryShelf } from './category-shelf';
import {
  BOARD_ERROR_CLASS,
  CATEGORY_COLUMN_CLASS,
  GRID_LABEL,
  INCOME_ERROR_MESSAGE,
  NOTHING_POSTED_TITLE,
  VALUES_ERROR_MESSAGE,
} from './category.constant';

export const CategoryBoard = ({ view }: ICategoryViewProps) => {
  const { groups, undetailed, selectedId, periodId, valuesLoading, hasIncomeSkeleton } = view;
  const trackFocus = useCategoryFocus();
  const hasCards = groups.cards.length > 0 || undetailed !== null || hasIncomeSkeleton;
  const isEmpty = !hasCards && view.hasNothingPosted;
  const showsIncomeError = !hasCards && view.hasIncome && view.incomeError;
  // Sem painel ao lado, o aviso dos valores fica no lugar dos cartões.
  const showsValuesError = view.valuesError && !view.isWide;
  const rootRef = useRef<HTMLDivElement>(null);

  const retry = () => {
    // O botão sai da tela ao recarregar: sem isto o foco cairia no body.
    rootRef.current?.focus({ preventScroll: true });
    view.retry();
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="region"
      aria-label={GRID_LABEL}
      aria-busy={view.isStale}
      onFocus={trackFocus}
      className={cn(
        CATEGORY_COLUMN_CLASS,
        'outline-none',
        'transition-opacity duration-200 motion-reduce:transition-none',
        view.isStale && 'opacity-60'
      )}
    >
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
      {showsValuesError && (
        <BlockError message={VALUES_ERROR_MESSAGE} onRetry={retry} className={BOARD_ERROR_CLASS} />
      )}
      {showsIncomeError && (
        <BlockError message={INCOME_ERROR_MESSAGE} onRetry={retry} className={BOARD_ERROR_CLASS} />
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
