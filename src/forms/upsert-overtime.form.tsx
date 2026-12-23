'use client';

import { DESCRIPTION_MAX_LENGTH } from '@/schemas/form-limits.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';

import { BaseForm } from '@/components/forms/base-form';
import { BaseShiftPicker } from '@/components/forms/base-shift-picker';
import { BaseInput } from '@/components/forms/base-input';
import { BaseSelect } from '@/components/forms/base-select';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { FN_UTILS_DATE } from '@/lib/date';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { Form } from '@/components/ui/form';
import { Category } from '@/api/generated';
import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { useGetCompanies } from '@/api/generated/hooks/companies/companies';
import {
  getGetOvertimeQueryKey,
  getGetOvertimeSummaryQueryKey,
  usePostOvertime,
  usePutOvertimeId,
} from '@/api/generated/hooks/overtime/overtime';
import {
  overtimeRange,
  getUpsertOvertimeDefaultValues,
  UpsertOvertimeSchema,
} from '@/schemas/overtime.schema';
import type { UpsertOvertimeFormProps } from '@/types/forms.type';
import type { UpsertOvertimeFormValues } from '@/types/schemas.type';
import { calcHours } from './upsert-overtime.form.helpers';

const FIELDS = ['companyId', 'categoryId', 'description', 'date', 'start', 'end'] as const;

export const UpsertOvertimeForm = ({ overtimeRecord }: UpsertOvertimeFormProps) => {
  let recordDescription = '';
  if (overtimeRecord?.description != null) recordDescription = overtimeRecord.description;

  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<UpsertOvertimeFormValues>({
      schema: UpsertOvertimeSchema,
      defaultValues: overtimeRecord
        ? {
            companyId: overtimeRecord.companyId,
            categoryId: '',
            description: recordDescription,
            date: FN_UTILS_DATE.toBusinessDatetimeLocal(overtimeRecord.startTime).slice(0, 10),
            start: FN_UTILS_DATE.toBusinessDatetimeLocal(overtimeRecord.startTime).slice(11, 16),
            end: FN_UTILS_DATE.toBusinessDatetimeLocal(overtimeRecord.endTime).slice(11, 16),
          }
        : getUpsertOvertimeDefaultValues(),
      invalidateKeys: [
        getGetOvertimeQueryKey(),
        getGetOvertimeSummaryQueryKey(),
        ...freeBalanceQueryKeys(),
      ],
      errorFields: [...FIELDS],
      successMessage: {
        create: 'Hora extra registrada com sucesso',
        update: 'Hora extra atualizada com sucesso',
      },
    });

  const date = form.watch('date');
  const start = form.watch('start');
  const end = form.watch('end');
  const companyId = form.watch('companyId');

  const { data: companies, isLoading: isLoadingCompanies } = useGetCompanies();
  const { data: categories, isLoading: isLoadingCategories } = useGetCategories();

  const selectedCompany = companies?.data?.find((c) => c.id === companyId);
  const hours = calcHours(date, start, end);
  const preview =
    hours !== null && selectedCompany ? Math.round(hours * selectedCompany.hourlyRate) : null;

  const { mutate: createOvertime, isPending: isCreating } = usePostOvertime({
    mutation: {
      onSuccess: onCreated,
      onError,
    },
  });

  const { mutate: updateOvertime, isPending: isUpdating } = usePutOvertimeId({
    mutation: {
      onSuccess: onUpdated,
      onError,
    },
  });

  const handleSubmit = (data: UpsertOvertimeFormValues) => {
    const { startLocal, endLocal } = overtimeRange(data.date, data.start, data.end);
    let description = '';
    if (data.description != null) description = data.description;

    const payload = {
      companyId: data.companyId,
      categoryId: data.categoryId || undefined,
      description,
      startTime: FN_UTILS_DATE.fromBusinessDatetimeLocal(startLocal),
      endTime: FN_UTILS_DATE.fromBusinessDatetimeLocal(endLocal),
    };

    if (overtimeRecord) {
      updateOvertime({ id: overtimeRecord.id, data: payload });
    } else {
      createOvertime({ data: payload });
    }
  };

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleSubmit)}>
          <BaseSelect
            control={form.control}
            name="companyId"
            label="Empresa"
            isLoading={isLoadingCompanies}
            emptyMessage="Nenhuma empresa. Cadastre em Gerenciar empresas."
            options={
              companies?.data?.map((c) => ({
                label: c.name,
                value: c.id,
              })) || []
            }
          />
          <BaseShiftPicker control={form.control} dateName="date" startName="start" endName="end" />
          {hours !== null && preview !== null && (
            <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              {hours.toFixed(2).replace('.', ',')} h ={' '}
              <span className="font-semibold text-foreground">
                {FN_UTILS_NUMBERS.formatCurrency(preview)}
              </span>
            </div>
          )}
          <BaseInput
            control={form.control}
            name="description"
            label="Descrição (opcional)"
            placeholder="Ex: Sprint review extra"
            maxLength={DESCRIPTION_MAX_LENGTH}
          />
          <BaseSelect
            control={form.control}
            name="categoryId"
            label="Categoria (opcional)"
            isLoading={isLoadingCategories}
            emptyMessage="Nenhuma categoria disponível"
            options={
              categories?.data?.map((cat: Category) => ({
                label: cat.name,
                value: cat.id,
              })) || []
            }
          />
          <DialogFormFooter
            submitLabel={overtimeRecord ? 'Atualizar' : 'Registrar'}
            isLoading={isCreating || isUpdating}
          />
        </BaseForm>
      </Form>
    </>
  );
};
