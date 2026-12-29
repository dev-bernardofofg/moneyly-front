'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import { cn } from '@/lib/utils';
import type { ICategoryTile } from '@/types/routes-categories.type';
import { Tag } from 'lucide-react';
import { useRef } from 'react';
import { CategoriesSkeleton } from './categories-skeleton';
import { CategoryPanel } from './category-panel';
import { CategoryPeriod } from './category-period';
import { CategoryTile } from './category-tile';
import { useCategoryAction } from './category.action';
import {
  CATEGORY_BODY_CLASS,
  CATEGORY_DETAIL_LABEL,
  CATEGORY_GRID_CLASS,
  CATEGORY_LAYOUT_CLASS,
  CATEGORY_PANEL_CLASS,
  CATEGORY_SHEET_BODY_CLASS,
  CATEGORY_SHEET_CLASS,
  GRID_LABEL,
  LIST_ERROR_MESSAGE,
} from './category.constant';
import { HiddenCategories } from './hidden-categories';

const CategoriesPage = () => {
  const view = useCategoryAction();
  const { tiles, selected, periodId, valuesLoading, isStale } = view;
  const bodyRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const retryList = () => {
    // O botão sai da tela ao recarregar: sem isto o foco cairia no body.
    bodyRef.current?.focus({ preventScroll: true });
    view.retry();
  };

  // Valor que ainda espera as entradas é carregando, não indisponível.
  const isTileLoading = (tile: ICategoryTile) =>
    valuesLoading || (view.incomeLoading && tile.amount === null);

  let panel: React.ReactNode = null;
  if (selected) {
    panel = (
      <CategoryPanel
        tile={selected}
        periodId={periodId}
        accounts={view.accounts}
        selectableIds={view.selectableIds}
        isLoading={isTileLoading(selected)}
        valuesError={view.valuesError}
        incomeError={view.incomeError}
        onSelectPeriod={view.selectPeriod}
        onRemove={view.remove}
        onRetry={view.retry}
        onKeep={view.keep}
        isStale={isStale}
      />
    );
  }

  return (
    <Fade>
      <Header
        title="Categorias"
        actions={[
          <BaseDialog
            key="new-category-dialog"
            title="Nova categoria"
            description="Adicione uma nova categoria"
            trigger={<BaseButton clickAction="create">Nova categoria</BaseButton>}
          >
            <UpsertCategoryForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: Tag,
            label: 'Nova categoria',
            dialogTitle: 'Nova categoria',
            dialogDescription: 'Adicione uma nova categoria',
            children: <UpsertCategoryForm />,
          },
        ]}
      />
      <div ref={bodyRef} tabIndex={-1} className={cn(CATEGORY_BODY_CLASS, 'outline-none')}>
        {view.listError && (
          <BlockError message={LIST_ERROR_MESSAGE} onRetry={retryList} className="self-start" />
        )}
        {view.isLoading && <CategoriesSkeleton />}
        {!view.isLoading && !view.listError && (
          <div className={cn(CATEGORY_LAYOUT_CLASS, 'tablet:min-h-0')}>
            <ul
              aria-label={GRID_LABEL}
              aria-busy={isStale}
              className={cn(
                CATEGORY_GRID_CLASS,
                'tablet:min-h-0 transition-opacity duration-200 motion-reduce:transition-none',
                // A grade rola sozinha quando não cabe; a folga de 4 px é do contorno de foco.
                'tablet:-m-1 tablet:overflow-y-auto tablet:p-1',
                isStale && 'opacity-60'
              )}
            >
              <CategoryPeriod summary={view.summary} isLoading={valuesLoading} />
              {tiles.map((tile) => (
                <CategoryTile
                  key={tile.id}
                  tile={tile}
                  isSelected={tile.id === selected?.id}
                  isLoading={isTileLoading(tile)}
                  periodId={periodId}
                  onSelect={view.select}
                />
              ))}
              <HiddenCategories
                hidden={view.hidden}
                hasError={view.hiddenError}
                spentById={view.spentById}
                onRetry={view.retry}
              />
            </ul>
            {view.isWide && selected && (
              <aside aria-label={CATEGORY_DETAIL_LABEL} className={CATEGORY_PANEL_CLASS}>
                {panel}
              </aside>
            )}
          </div>
        )}
      </div>
      <Sheet
        open={view.isSheetOpen}
        onOpenChange={(open) => {
          if (!open) view.closeSheet();
        }}
      >
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          ref={sheetRef}
          className={cn(CATEGORY_SHEET_CLASS, 'outline-none')}
          onOpenAutoFocus={(event) => {
            // O primeiro foco seria uma coluna: um Enter trocaria o período do app.
            event.preventDefault();
            sheetRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            // Sem SheetTrigger o Radix não sabe para onde devolver o foco.
            event.preventDefault();
            view.focusSelected();
          }}
        >
          <SheetTitle className="sr-only">{CATEGORY_DETAIL_LABEL}</SheetTitle>
          <div className={CATEGORY_SHEET_BODY_CLASS}>{panel}</div>
        </SheetContent>
      </Sheet>
    </Fade>
  );
};

export default CategoriesPage;
