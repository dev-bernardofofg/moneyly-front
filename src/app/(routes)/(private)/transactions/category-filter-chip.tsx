'use client';

import type { TransactionCategory } from '@/api/generated/types/TransactionCategory';
import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ICategoryFilterChipProps } from '@/types/routes-transactions.type';
import { X } from 'lucide-react';
import { CATEGORY_CHIP_COPY } from './transaction.constant';

export const CategoryFilterChip = ({
  categoryId,
  rows,
  onRemove,
  className,
}: ICategoryFilterChipProps) => {
  const { data } = useGetCategories();
  let category: TransactionCategory | undefined = data?.data?.find(
    (item) => item.id === categoryId
  );
  // Categoria global oculta não vem na lista: o nome sai de uma linha já filtrada por ela.
  if (!category) category = rows.find((row) => row.category?.id === categoryId)?.category;
  let name: string = CATEGORY_CHIP_COPY.fallback;
  let removeLabel: string = CATEGORY_CHIP_COPY.remove;
  if (category) {
    name = category.name;
    removeLabel = `${CATEGORY_CHIP_COPY.remove} ${category.name}`;
  }

  return (
    <Badge
      variant="outline"
      className={cn('h-10 max-w-full shrink gap-2 bg-card pr-1 pl-4 text-sm', className)}
    >
      <span className="truncate">{name}</span>
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <X aria-hidden className="size-4" />
      </button>
    </Badge>
  );
};
