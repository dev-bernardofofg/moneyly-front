'use client';

import type { TransactionCategory } from '@/api/generated/types/TransactionCategory';
import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { ITransactionCategoryMenuProps } from '@/types/routes-transactions.type';
import { ChevronDown, Loader2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { NO_CATEGORY_LABEL } from './transaction.table.constant';
import { categoryStyle } from './transaction.table.helpers';
import { usePatchTransaction } from './use-patch-transaction';

export const TransactionCategoryMenu = ({
  transaction,
  categoryFilter,
  onRowLeave,
}: ITransactionCategoryMenuProps) => {
  const [open, setOpen] = useState(false);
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
  const { Icon, color } = categoryStyle(name);

  const choose = (category: string) => {
    if (category !== transaction.category?.id) patch({ category });
  };

  return (
    <DropdownMenu open={open} onOpenChange={(next) => setOpen(next && !saving)}>
      <DropdownMenuTrigger
        ref={triggerRef}
        aria-label={`Categoria de ${transaction.displayTitle}: ${name}`}
        aria-busy={saving != null}
        className="group/category flex h-8 w-40 items-center gap-2 rounded-lg bg-(--category)/12 px-2.5 text-[13px] font-medium text-foreground transition-shadow hover:ring-1 hover:ring-input focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-busy:opacity-70"
        style={{ '--category': color } as React.CSSProperties}
      >
        <Icon aria-hidden className="size-3.5 shrink-0 text-(--category)" />
        <span className="truncate">{name}</span>
        {saving ? (
          <Loader2 aria-hidden className="ml-auto size-3.5 shrink-0 animate-spin" />
        ) : (
          <ChevronDown
            aria-hidden
            className="ml-auto size-3.5 shrink-0 text-muted-foreground group-hover/category:text-foreground"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 w-52">
        <DropdownMenuRadioGroup value={current?.id} onValueChange={choose}>
          {categories.map((category) => {
            const style = categoryStyle(category.name);
            return (
              <DropdownMenuRadioItem key={category.id} value={category.id}>
                <style.Icon aria-hidden style={{ color: style.color }} />
                <span className={cn('truncate', category.id === current?.id && 'font-semibold')}>
                  {category.name}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
