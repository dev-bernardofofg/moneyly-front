'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { Badge } from '@/components/ui/badge';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import type { ICategoryOriginProps, ICategoryTableProps } from '@/types/routes-categories.type';
import { PencilIcon, Trash2 } from 'lucide-react';
import { useCategoryAction } from './category.action';
import { isGlobalCategory } from './category.utils';

const CategoryOrigin = ({ category }: ICategoryOriginProps) => (
  <Badge variant={isGlobalCategory(category) ? 'secondary' : 'default'}>
    {isGlobalCategory(category) ? 'Moneyly' : 'Sua'}
  </Badge>
);

export const CategoryTable = ({
  categories,
  tableOptions,
  onPaginationChange,
  isLoading,
}: ICategoryTableProps) => {
  const {
    categoryActions: { mutate, isPending },
  } = useCategoryAction();

  const handleConfirm = (id: string) => {
    mutate({ id });
  };

  return (
    <BaseTable
      paginationLabel="categorias"
      data={categories || []}
      loading={isLoading}
      emptyMessage="Nenhuma categoria encontrada"
      pagination={tableOptions.pagination}
      onPaginationChange={onPaginationChange}
      actions={(item) => (
        <div className="flex items-center gap-2">
          <BaseDialog
            title="Editar categoria"
            description="Editar categoria"
            trigger={
              <RowActionButton icon={PencilIcon} label="Editar" disabled={isGlobalCategory(item)} />
            }
          >
            <UpsertCategoryForm category={item} />
          </BaseDialog>
          <ConfirmActionForm
            isLoading={isPending}
            onConfirm={() => handleConfirm(item.id || '')}
            title="Remover categoria"
            description="Tem certeza que deseja remover esta categoria?"
            trigger={<RowActionButton icon={Trash2} label="Remover" destructive />}
          />
        </div>
      )}
      mobileCard={(item) => (
        <div className="flex min-w-0 items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-medium">{item.name}</p>
          <CategoryOrigin category={item} />
        </div>
      )}
      columns={[
        {
          header: 'Nome',
          accessorKey: 'name',
          cell: (_, item) => (
            <span className="text-[15px] font-medium text-foreground">{item.name}</span>
          ),
        },
        {
          header: 'Origem',
          accessorKey: 'userId',
          cell: (_, item) => <CategoryOrigin category={item} />,
        },
      ]}
    />
  );
};
