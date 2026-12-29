'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useShowCategory } from '@/hooks/use-show-category';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IHiddenCategoriesProps } from '@/types/routes-categories.type';
import { Eye } from 'lucide-react';
import { CategoryChip } from './category-chip';
import {
  HIDDEN_DIALOG_DESCRIPTION,
  HIDDEN_DIALOG_TITLE,
  HIDDEN_ERROR_MESSAGE,
  HIDDEN_LOADING_LABEL,
  NOTHING_HIDDEN_DESCRIPTION,
  SHOW_AGAIN_LABEL,
  showAgainName,
} from './category.constant';
import { HiddenSummary } from './hidden-summary';

export const HiddenCategories = ({
  hidden,
  hasError,
  spentById,
  onRetry,
}: IHiddenCategoriesProps) => {
  const { show, showingId } = useShowCategory();
  const isLoading = !hidden && !hasError;
  let rows = hidden;
  if (!rows) rows = [];
  const spent = rows.reduce((sum, category) => {
    const amount = spentById.get(category.id);
    if (!amount) return sum;
    return sum + amount;
  }, 0);
  let description = HIDDEN_DIALOG_DESCRIPTION;
  if (hidden && hidden.length === 0) description = NOTHING_HIDDEN_DESCRIPTION;
  let loadingName: string | undefined;
  if (isLoading) loadingName = HIDDEN_LOADING_LABEL;

  return (
    <li className="grid min-w-0">
      {/* O diálogo fica montado em todos os estados: tentar de novo não pode fechá-lo. */}
      <BaseDialog
        title={HIDDEN_DIALOG_TITLE}
        description={description}
        trigger={
          <button
            type="button"
            aria-label={loadingName}
            className="flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-input p-2 text-center text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
          >
            <HiddenSummary hidden={hidden} hasError={hasError} spent={spent} />
          </button>
        }
      >
        {isLoading && <Skeleton className="h-24 w-full" />}
        {hasError && !hidden && (
          <BlockError message={HIDDEN_ERROR_MESSAGE} onRetry={onRetry} className="py-0" />
        )}
        {rows.length > 0 && (
          <ul className="divide-y">
            {rows.map((category) => {
              const amount = spentById.get(category.id);
              return (
                <li key={category.id} className="flex items-center gap-2.5 py-2">
                  <CategoryChip name={category.name} />
                  <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
                  {Boolean(amount) && (
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {FN_UTILS_NUMBERS.formatCurrency(Number(amount))}
                    </span>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 shrink-0 md:h-9"
                    aria-label={showAgainName(category.name)}
                    aria-disabled={showingId === category.id}
                    onClick={() => {
                      // Sem `disabled`: o botão perderia o foco enquanto salva.
                      if (showingId === category.id) return;
                      show(category);
                    }}
                  >
                    <Eye aria-hidden className="size-4" />
                    {SHOW_AGAIN_LABEL}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </BaseDialog>
    </li>
  );
};
