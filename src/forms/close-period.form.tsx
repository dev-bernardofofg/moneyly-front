'use client';

import { usePostUserFinancialPeriodsClose } from '@/api/generated/hooks/user/user';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseForm } from '@/components/forms/base-form';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { Form } from '@/components/ui/form';
import { usePeriodChange } from '@/hooks/use-period-change';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { FN_UTILS_DATE } from '@/lib/date';
import { buildClosePeriodSchema } from '@/schemas/period.schema';
import type { IClosePeriodFormProps } from '@/types/forms.type';
import type { ClosePeriodFormValues } from '@/types/schemas.type';
import { parseISO } from 'date-fns';
import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { PERIOD_DAY_PATTERN } from './period.form.constant';
import { calendarYears, suggestExpectedLastDay } from './period.form.helpers';

export const ClosePeriodForm = ({ startDate }: IClosePeriodFormProps) => {
  const [today] = useState(() => FN_UTILS_DATE.today());
  const [isExpectedPicked, setIsExpectedPicked] = useState(false);
  const startDay = FN_UTILS_DATE.businessDay(startDate);
  const refreshPeriods = usePeriodChange();

  const { form, onCreated, onError, DialogCloseHidden } = useUpsertDialog<ClosePeriodFormValues>({
    schema: buildClosePeriodSchema({ startDay, today }),
    defaultValues: { lastDay: today, expectedLastDay: suggestExpectedLastDay(today) },
    invalidateKeys: [],
    errorFields: ['lastDay'],
    successMessage: { create: 'Período fechado', update: 'Período fechado' },
  });
  const lastDay = useWatch({ control: form.control, name: 'lastDay' });

  const close = usePostUserFinancialPeriodsClose({
    mutation: {
      onSuccess: (response) => {
        onCreated();
        void refreshPeriods(response.data?.open.id);
      },
      onError,
    },
  });

  const handleLastDayChange = (day: string) => {
    if (isExpectedPicked) return;
    form.setValue('expectedLastDay', suggestExpectedLastDay(day));
  };

  const handleSubmit = (data: ClosePeriodFormValues) =>
    close.mutate({
      data: {
        lastDay: data.lastDay,
        expectedEnd: FN_UTILS_DATE.addDays(data.expectedLastDay, 1),
      },
    });

  // Fechado com o último dia = hoje, o período novo só começa amanhã.
  if (startDay > today) {
    return (
      <p className="text-sm text-muted-foreground">
        O período atual começa em {FN_UTILS_DATE.formatDay(startDay, PERIOD_DAY_PATTERN)}. Você
        poderá fechá-lo a partir desse dia.
      </p>
    );
  }

  const years = calendarYears(today);
  // Clicar no dia já escolhido desmarca, e o campo fica vazio.
  let minExpected: Date | undefined;
  if (lastDay) minExpected = parseISO(FN_UTILS_DATE.addDays(lastDay, 1));

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleSubmit)}>
          <BaseDatePicker
            control={form.control}
            name="lastDay"
            label="Último dia do período"
            description="O próximo período começa no dia seguinte."
            minDate={parseISO(startDay)}
            maxDate={parseISO(today)}
            onValueChange={handleLastDayChange}
            {...years}
          />
          <BaseDatePicker
            control={form.control}
            name="expectedLastDay"
            label="Fim previsto do próximo período"
            minDate={minExpected}
            onValueChange={() => setIsExpectedPicked(true)}
            {...years}
          />
          <DialogFormFooter submitLabel="Fechar período" isLoading={close.isPending} />
        </BaseForm>
      </Form>
    </>
  );
};
