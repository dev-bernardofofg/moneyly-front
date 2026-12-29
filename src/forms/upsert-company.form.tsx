'use client';

import { COMPANY_NAME_MAX_LENGTH } from '@/schemas/form-limits.constant';
import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { FN_UTILS_STRING } from '@/lib/string';
import { Form } from '@/components/ui/form';
import {
  getGetCompaniesQueryKey,
  usePostCompanies,
  usePutCompaniesId,
} from '@/api/generated/hooks/companies/companies';
import { getGetOvertimeQueryKey } from '@/api/generated/hooks/overtime/overtime';
import { UpsertCompanyDefaultValues, UpsertCompanySchema } from '@/schemas/overtime.schema';
import type { IUpsertCompanyFormProps } from '@/types/forms.type';
import type { UpsertCompanyFormValues } from '@/types/schemas.type';

const FIELDS = ['name', 'hourlyRate'] as const;

export const UpsertCompanyForm = ({ company }: IUpsertCompanyFormProps) => {
  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<UpsertCompanyFormValues>({
      schema: UpsertCompanySchema,
      defaultValues: company
        ? {
            name: company.name,
            hourlyRate: FN_UTILS_STRING.formatCentsToMoneyInput(company.hourlyRate),
          }
        : UpsertCompanyDefaultValues,
      // Os plantões carregam o nome da empresa.
      invalidateKeys: [getGetCompaniesQueryKey(), getGetOvertimeQueryKey()],
      errorFields: [...FIELDS],
      successMessage: {
        create: 'Empresa criada com sucesso',
        update: 'Empresa atualizada com sucesso',
      },
    });

  const { mutate: createCompany, isPending: isCreating } = usePostCompanies({
    mutation: {
      onSuccess: onCreated,
      onError,
    },
  });

  const { mutate: updateCompany, isPending: isUpdating } = usePutCompaniesId({
    mutation: {
      onSuccess: onUpdated,
      onError,
    },
  });

  const handleSubmit = (data: UpsertCompanyFormValues) => {
    const hourlyRate = FN_UTILS_STRING.formatMoneyInputToCents(data.hourlyRate);

    if (company) {
      updateCompany({ id: company.id, data: { name: data.name, hourlyRate } });
    } else {
      createCompany({ data: { name: data.name, hourlyRate } });
    }
  };

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleSubmit)}>
          <BaseInput
            control={form.control}
            name="name"
            label="Nome da empresa"
            placeholder="Ex: Acme Corp"
            maxLength={COMPANY_NAME_MAX_LENGTH}
            autoFocus
          />
          <BaseInput
            control={form.control}
            name="hourlyRate"
            label="Valor por hora"
            type="money"
            placeholder="0,00"
          />
          <DialogFormFooter
            submitLabel={company ? 'Atualizar' : 'Criar'}
            isLoading={isCreating || isUpdating}
          />
        </BaseForm>
      </Form>
    </>
  );
};
