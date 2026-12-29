'use client';

import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { Form } from '@/components/ui/form';
import {
  useGetCategoriesHidden,
  usePostCategoriesCreate,
  usePutCategoriesUpdateId,
} from '@/api/generated/hooks/categories/categories';
import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import { BaseButton } from '@/components/clickable/base-button';
import { useShowCategory } from '@/hooks/use-show-category';
import { findByCategoryName } from '@/lib/category-options';
import { useId, type AriaAttributes } from 'react';
import { useWatch } from 'react-hook-form';
import type { Category } from '@/api/generated';
import { CreateCategoryDefaultValues, CreateCategorySchema } from '@/schemas/category.schema';
import type { IUpsertCategoryFormProps } from '@/types/forms.type';
import type { CreateCategoryFormValues } from '@/types/schemas.type';

export const UpsertCategoryForm = ({ category }: IUpsertCategoryFormProps) => {
  const isUpdate = !!category;

  const { form, close, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<CreateCategoryFormValues>({
      schema: CreateCategorySchema,
      defaultValues: category ? { name: category.name } : CreateCategoryDefaultValues,
      invalidateKeys: categoryDataQueryKeys(),
      errorFields: ['name'],
      successMessage: {
        create: 'Categoria criada com sucesso',
        update: 'Categoria atualizada com sucesso',
      },
    });

  const createMutation = usePostCategoriesCreate({
    mutation: { onSuccess: onCreated, onError },
  });

  const updateMutation = usePutCategoriesUpdateId({
    mutation: { onSuccess: onUpdated, onError },
  });

  const { data: hidden } = useGetCategoriesHidden();
  const name = useWatch({ control: form.control, name: 'name' });
  let hiddenMatch: Category | undefined;
  if (hidden) hiddenMatch = findByCategoryName(hidden.data, name);
  const hiddenMatchId = useId();
  // Fecha por close(): o nome digitado deixa o form sujo e o DialogClose pediria confirmação.
  const { show, isShowing } = useShowCategory(close);

  // Só quando há aviso: undefined apagaria o aria-invalid e o aria-describedby do FormControl.
  const nameFieldProps: AriaAttributes = {};
  if (hiddenMatch) {
    nameFieldProps['aria-invalid'] = true;
    nameFieldProps['aria-describedby'] = hiddenMatchId;
  }

  const handleForm = (data: CreateCategoryFormValues) => {
    if (hidden && findByCategoryName(hidden.data, data.name)) return;
    if (isUpdate) {
      updateMutation.mutate({ id: category?.id || '', data: { name: data.name } });
    } else {
      createMutation.mutate({ data: { name: data.name } });
    }
  };

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleForm)}>
          <BaseInput
            name="name"
            label="Nome"
            control={form.control}
            placeholder="Ex: Alimentação"
            autoFocus
            {...nameFieldProps}
          />
          {hiddenMatch && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id={hiddenMatchId} role="alert" className="text-sm text-expense-strong">
                Já existe {hiddenMatch.name} nas ocultas.
              </p>
              <BaseButton
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Mostrar ${hiddenMatch.name} de novo`}
                aria-describedby={hiddenMatchId}
                isLoading={isShowing}
                onClick={() => show(hiddenMatch)}
              >
                Mostrar de novo
              </BaseButton>
            </div>
          )}
          <DialogFormFooter
            submitLabel={isUpdate ? 'Atualizar categoria' : 'Criar categoria'}
            isLoading={isUpdate ? updateMutation.isPending : createMutation.isPending}
          />
        </BaseForm>
      </Form>
    </>
  );
};
