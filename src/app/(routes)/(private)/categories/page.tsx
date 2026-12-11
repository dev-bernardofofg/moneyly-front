'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import { Tag } from 'lucide-react';
import { CategoryTable } from './category.table';
import { useCategoryAction } from './category.action';

const CategoriesPage = () => {
  const { data, isLoading, paginationParams, setPaginationParams } = useCategoryAction();
  let total = 0;
  if (data?.pagination?.total != null) total = data.pagination.total;
  let totalPages = 0;
  if (data?.pagination?.totalPages != null) totalPages = data.pagination.totalPages;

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
      <StaggeredFade
        variant="page"
        className="grid grid-rows-[auto_auto] content-start"
        itemClassNames={['min-w-0', 'min-w-0']}
      >
        <p className="rounded-2xl border border-border bg-highlight px-[18px] py-3.5 text-sm text-muted-foreground">
          As categorias do Moneyly são fixas: não dá para renomeá-las. As suas podem ser renomeadas
          ou excluídas.
        </p>
        <CategoryTable
          categories={data?.data || []}
          tableOptions={{
            pagination: {
              ...paginationParams,
              total,
              totalPages,
            },
          }}
          onPaginationChange={setPaginationParams}
          isLoading={isLoading}
        />
      </StaggeredFade>
    </Fade>
  );
};

export default CategoriesPage;
