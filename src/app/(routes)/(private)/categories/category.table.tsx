'use client';

import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseTable } from '@/components/tables/base-table';
import { FN_UTILS_DATE } from '@/lib/date';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertCategoryForm } from '@/forms/upsert-category.form';
import type { CategoryTableProps } from '@/types/routes-categories.type';
import { PencilIcon, Trash2 } from 'lucide-react';
import { useCategoryAction } from './category.action';

export const CategoryTable = ({
  categories,
  tableOptions,
  onPaginationChange,
  isLoading,
}: CategoryTableProps) => {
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
            trigger={<RowActionButton icon={PencilIcon} label="Editar" />}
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
        <div className="min-w-0">
          <p className="truncate font-medium">{item.name}</p>
          {item.createdAt && (
            <p className="text-xs text-muted-foreground">
              Criada em {FN_UTILS_DATE.formatInBusinessTZ(item.createdAt, 'dd/MM/yyyy')}
            </p>
          )}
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
          header: 'Criado em',
          accessorKey: 'createdAt',
          cell: (_, item) => {
            if (!item.createdAt) return null;
            return (
              <div className="flex flex-col text-sm font-medium text-muted-foreground">
                <span>{FN_UTILS_DATE.formatInBusinessTZ(item.createdAt, 'dd/MM/yyyy')}</span>
                <span>{FN_UTILS_DATE.formatInBusinessTZ(item.createdAt, 'HH:mm')}</span>
              </div>
            );
          },
        },
        {
          header: 'Atualizado em',
          accessorKey: 'updatedAt',
          cell: (_, item) => {
            if (!item.updatedAt) return null;
            return (
              <div className="flex flex-col text-sm font-medium text-muted-foreground">
                <span>{FN_UTILS_DATE.formatInBusinessTZ(item.updatedAt, 'dd/MM/yyyy')}</span>
                <span>{FN_UTILS_DATE.formatInBusinessTZ(item.updatedAt, 'HH:mm')}</span>
              </div>
            );
          },
        },
      ]}
    />
  );
};
