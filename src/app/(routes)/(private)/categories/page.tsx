'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { PeriodRow } from '@/components/layout/period-row';
import { Fade } from '@/components/motions/fade';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import { cn } from '@/lib/utils';
import { Tag } from 'lucide-react';
import { useRef } from 'react';
import { CategoriesSkeleton } from './categories-skeleton';
import { CategoryBoard } from './category-board';
import { CategoryDetail } from './category-detail';
import { CategorySheet } from './category-sheet';
import { useCategoryAction } from './category.action';
import {
  CATEGORY_BODY_CLASS,
  CATEGORY_DETAIL_LABEL,
  CATEGORY_LAYOUT_CLASS,
  CATEGORY_PANEL_CLASS,
  LIST_ERROR_MESSAGE,
} from './category.constant';

const CategoriesPage = () => {
  const view = useCategoryAction();
  const bodyRef = useRef<HTMLDivElement>(null);

  const retryList = () => {
    // O botão sai da tela ao recarregar: sem isto o foco cairia no body.
    bodyRef.current?.focus({ preventScroll: true });
    view.retry();
  };

  return (
    <Fade>
      <Header
        title="Categorias"
        showPeriod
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
        <PeriodRow />
        {view.listError && (
          <BlockError message={LIST_ERROR_MESSAGE} onRetry={retryList} className="self-start" />
        )}
        {view.isLoading && <CategoriesSkeleton />}
        {!view.isLoading && !view.listError && (
          <div className={CATEGORY_LAYOUT_CLASS}>
            <CategoryBoard view={view} />
            {view.isWide && (view.selectedId || view.isAwaitingTarget) && (
              <aside aria-label={CATEGORY_DETAIL_LABEL} className={CATEGORY_PANEL_CLASS}>
                <CategoryDetail view={view} />
              </aside>
            )}
          </div>
        )}
      </div>
      <CategorySheet view={view} />
    </Fade>
  );
};

export default CategoriesPage;
