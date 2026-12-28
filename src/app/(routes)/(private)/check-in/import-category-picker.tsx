'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { getErrorMessage } from '@/lib/errors';
import {
  getGetCategoriesQueryKey,
  useGetCategories,
  usePostCategoriesCreate,
} from '@/api/generated/hooks/categories/categories';
import type { TransactionCategory } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { CustomAxiosError } from '@/types/error.type';
import type { IImportCategoryPickerProps } from '@/types/routes-check-in.type';
import { Input } from '@/components/ui/input';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { CategoryMenu } from '@/components/forms/category-menu';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { CHOOSE_CATEGORY_LABEL } from './check-in.constant';

export const ImportCategoryPicker = ({
  label,
  value,
  isOpen,
  disabled,
  onChange,
}: IImportCategoryPickerProps) => {
  const queryClient = useQueryClient();
  const { data: categories } = useGetCategories();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const returnsFocus = useRef(false);
  let categoryList: TransactionCategory[] = [];
  if (categories?.data != null) categoryList = categories.data;

  const closeForm = () => {
    returnsFocus.current = true;
    setCreating(false);
  };

  // O formulário sai da tela com o foco dentro: ele volta para o botão que o abriu. Quem já foi
  // para outro lugar não é puxado de volta.
  const receiveFocus = (trigger: HTMLButtonElement | null) => {
    if (!trigger || !returnsFocus.current) return;
    returnsFocus.current = false;
    if (document.activeElement === document.body) trigger.focus();
  };

  const create = usePostCategoriesCreate({
    mutation: {
      onSuccess: (response) => {
        queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
        const id = response.data?.id;
        if (id) onChange(id);
        toast.success(`Categoria "${name.trim()}" criada`);
        closeForm();
        setName('');
      },
      onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
    },
  });

  const canCreate = !disabled && !create.isPending && name.trim() !== '';
  const handleCreate = () => {
    if (canCreate) create.mutate({ data: { name: name.trim() } });
  };

  if (creating) {
    return (
      <div className="flex w-full items-center gap-1 md:w-80">
        <Input
          autoFocus
          aria-label={`Nova categoria para ${label}`}
          placeholder="Nome da categoria"
          value={name}
          disabled={disabled}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            handleCreate();
          }}
        />
        <BaseButton
          type="button"
          size="sm"
          disabled={!canCreate}
          isLoading={create.isPending}
          onClick={handleCreate}
        >
          Criar
        </BaseButton>
        <BaseButton type="button" size="sm" variant="ghost" onClick={closeForm}>
          Cancelar
        </BaseButton>
      </div>
    );
  }

  const chosen = categoryList.find(({ id }) => id === value);
  const isUnset = isOpen || !chosen;
  let shownName = CHOOSE_CATEGORY_LABEL;
  if (chosen && !isOpen) shownName = chosen.name;

  return (
    <CategoryMenu
      triggerRef={receiveFocus}
      label={`Categoria de ${label}`}
      name={shownName}
      value={isUnset ? undefined : value}
      categories={categoryList}
      isUnset={isUnset}
      disabled={disabled}
      className={cn(
        'h-11 w-full disabled:pointer-events-none disabled:opacity-40 md:h-8 md:w-40',
        isUnset && 'bg-warn/12 ring-1 ring-inset ring-input dark:not-focus-visible:ring-warn/50'
      )}
      onChoose={onChange}
    >
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => setCreating(true)}>+ Nova categoria</DropdownMenuItem>
    </CategoryMenu>
  );
};
