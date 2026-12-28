'use client';

import type { TransactionCategory } from '@/api/generated/types/TransactionCategory';
import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { CategoryMenu } from '@/components/forms/category-menu';
import type { ITransactionCategoryMenuProps } from '@/types/routes-transactions.type';
import { useRef } from 'react';
import { NO_CATEGORY_LABEL } from './transaction.table.constant';
import { usePatchTransaction } from './use-patch-transaction';

export const TransactionCategoryMenu = ({
  transaction,
  categoryFilter,
  onRowLeave,
}: ITransactionCategoryMenuProps) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { data } = useGetCategories();
  const { patch, saving } = usePatchTransaction(transaction.id, ({ category }) => {
    const leaves = categoryFilter != null && categoryFilter !== category;
    // Quem já foi para outra linha não perde o foco para a lista.
    const isFocusHere =
      document.activeElement === triggerRef.current || document.activeElement === document.body;
    if (leaves && isFocusHere) onRowLeave();
  });

  let categories: TransactionCategory[] = [];
  if (data?.data != null) categories = data.data;
  let current: TransactionCategory | undefined = transaction.category;
  if (saving) current = categories.find(({ id }) => id === saving.category);
  let name = NO_CATEGORY_LABEL;
  if (current) name = current.name;

  const choose = (category: string) => {
    if (category !== transaction.category?.id) patch({ category });
  };

  return (
    <CategoryMenu
      triggerRef={triggerRef}
      label={`Categoria de ${transaction.displayTitle}`}
      name={name}
      value={current?.id}
      categories={categories}
      busy={saving != null}
      onChoose={choose}
    />
  );
};
