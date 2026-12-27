'use client';

import { usePatchUserFinancialPeriodsOpen } from '@/api/generated/hooks/user/user';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseForm } from '@/components/forms/base-form';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { Form } from '@/components/ui/form';
import { usePeriodChange } from '@/hooks/use-period-change';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { FN_UTILS_DATE } from '@/lib/date';
import { buildAdjustPeriodSchema } from '@/schemas/period.schema';
import type { IAdjustPeriodFormProps } from '@/types/forms.type';
import type { AdjustPeriodFormValues } from '@/types/schemas.type';
import { parseISO } from 'date-fns';
import { useState } from 'react';
import { calendarYears } from './period.form.helpers';

export const AdjustPeriodForm = ({ startDate, expectedEnd }: IAdjustPeriodFormProps) => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const startDay = FN_UTILS_DATE.businessDay(startDate);
  const refreshPeriods = usePeriodChange();

  const { form, onUpdated, onError, DialogCloseHidden } = useUpsertDialog<AdjustPeriodFormValues>({
    schema: buildAdjustPeriodSchema(startDay),
    defaultValues: { expectedLastDay: FN_UTILS_DATE.lastDayOf(expectedEnd) },
    invalidateKeys: [],
    errorFields: ['expectedLastDay'],
    successMessage: { create: 'Data prevista atualizada', update: 'Data prevista atualizada' },
  });

  const adjust = usePatchUserFinancialPeriodsOpen({
    mutation: {
      onSuccess: () => {
        onUpdated();
        void refreshPeriods();
      },
      onError,
    },
  });

  const handleSubmit = (data: AdjustPeriodFormValues) =>
    adjust.mutate({ data: { expectedEnd: FN_UTILS_DATE.addDays(data.expectedLastDay, 1) } });

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleSubmit)}>
          <BaseDatePicker
            control={form.control}
            name="expectedLastDay"
            label="Fim previsto"
            minDate={parseISO(startDay)}
            {...calendarYears(today)}
          />
          <DialogFormFooter submitLabel="Salvar" isLoading={adjust.isPending} />
        </BaseForm>
      </Form>
    </>
  );
};
