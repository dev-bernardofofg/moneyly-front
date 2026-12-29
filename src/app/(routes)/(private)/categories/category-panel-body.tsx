import { BlockError } from '@/components/states/block-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { categoryStyle } from '@/lib/category-style';
import type { ICategoryPanelBodyProps } from '@/types/routes-categories.type';
import { CloudOff } from 'lucide-react';
import { CategoryColumns } from './category-columns';
import { CategoryPanelValues } from './category-panel-values';
import { CategoryPlaces } from './category-places';
import {
  CATEGORY_TILE_KIND,
  INCOME_ERROR_MESSAGE,
  NOTHING_YET_TITLE,
  RETRY_LABEL,
  VALUES_ERROR_TEXT,
  VALUES_ERROR_TITLE,
  nothingYetText,
} from './category.constant';

export const CategoryPanelBody = ({
  tile,
  periodId,
  accounts,
  selectableIds,
  isLoading,
  valuesError,
  incomeError,
  onSelectPeriod,
  onRetry,
}: ICategoryPanelBodyProps) => {
  const { kind, name } = tile;

  if (isLoading) {
    return (
      <div aria-hidden className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="min-h-[170px] flex-1" />
      </div>
    );
  }

  if (valuesError) {
    return (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-2 py-4">
        <CloudOff aria-hidden className="size-9 text-muted-foreground" />
        <p className="text-lg font-semibold">{VALUES_ERROR_TITLE}</p>
        <p className="text-center text-sm text-muted-foreground">{VALUES_ERROR_TEXT}</p>
        <Button variant="outline" size="sm" className="h-11 md:h-9" onClick={onRetry}>
          {RETRY_LABEL}
        </Button>
      </div>
    );
  }

  if (kind === CATEGORY_TILE_KIND.unused) {
    const { Icon } = categoryStyle(name);
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
        <Icon aria-hidden className="size-9 text-muted-foreground" />
        <p className="text-lg font-semibold">{NOTHING_YET_TITLE}</p>
        <p className="text-sm text-muted-foreground">{nothingYetText(name)}</p>
      </div>
    );
  }

  const isUnknown = kind === CATEGORY_TILE_KIND.unknown;
  const showsIncomeError = incomeError && (isUnknown || kind === CATEGORY_TILE_KIND.income);

  return (
    <div className="flex flex-1 flex-col gap-3">
      {showsIncomeError && (
        <BlockError message={INCOME_ERROR_MESSAGE} onRetry={onRetry} className="py-0" />
      )}
      {!(isUnknown && showsIncomeError) && <CategoryPanelValues tile={tile} periodId={periodId} />}
      {!isUnknown && (
        <>
          <CategoryColumns
            tile={tile}
            selectableIds={selectableIds}
            onSelectPeriod={onSelectPeriod}
          />
          <CategoryPlaces tile={tile} periodId={periodId} accounts={accounts} />
        </>
      )}
    </div>
  );
};
