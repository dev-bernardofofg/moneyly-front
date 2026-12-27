'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseForm } from '@/components/forms/base-form';
import { useAuth } from '@/contexts/auth-provider';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_DATE } from '@/lib/date';
import {
  buildInitialConfigSchema,
  InitialConfigDefaultValues,
} from '@/schemas/initial-config.schema';
import { Form } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { parseISO } from 'date-fns';
import { Calendar, Info } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { getUserMe, usePostUserFinancialPeriodsStart } from '@/api/generated/hooks/user/user';
import { usePeriodChange } from '@/hooks/use-period-change';
import type { CustomAxiosError } from '@/types/error.type';
import type { IInitialConfigFormProps } from '@/types/forms.type';
import type { InitialConfigFormValues } from '@/types/schemas.type';
import { START_PERIOD_CONFLICT_STATUS } from './period.form.constant';
import { calendarYears } from './period.form.helpers';

export const InitialConfigForm = ({ onSuccess }: IInitialConfigFormProps) => {
  const { updateUser } = useAuth();
  const refreshPeriods = usePeriodChange();
  const [today] = useState(() => FN_UTILS_DATE.today());

  const form = useForm<InitialConfigFormValues>({
    resolver: zodResolver(buildInitialConfigSchema(today)),
    defaultValues: InitialConfigDefaultValues,
  });
  const startDate = useWatch({ control: form.control, name: 'startDate' });

  const refreshUser = async () => {
    const response = await getUserMe();
    if (response.data) updateUser(response.data);
    return response.data;
  };

  const finish = (periodId?: string) => {
    void refreshPeriods(periodId);
    onSuccess();
  };

  const { mutate: startPeriod, isPending } = usePostUserFinancialPeriodsStart({
    mutation: {
      onSuccess: async (response) => {
        toast.success('Configurações salvas com sucesso!');
        // O período já foi criado: falhar ao reler o usuário não segura o primeiro acesso.
        await refreshUser().catch(() => undefined);
        finish(response.data?.id);
      },
      onError: async (error) => {
        const apiError = error as unknown as CustomAxiosError;
        // O 409 também é "o período mudou": só segue se o primeiro acesso acabou mesmo.
        if (apiError.status === START_PERIOD_CONFLICT_STATUS) {
          const user = await refreshUser().catch(() => undefined);
          if (user?.firstAccess === false) return finish();
        }
        toastError(getErrorMessage(apiError));
      },
    },
  });

  const handleSubmit = (data: InitialConfigFormValues) =>
    startPeriod({
      data: {
        startDate: data.startDate,
        expectedEnd: FN_UTILS_DATE.addDays(data.expectedLastDay, 1),
      },
    });

  const years = calendarYears(today);
  let minExpected: Date | undefined;
  if (startDate) minExpected = parseISO(startDate);

  return (
    <Form {...form}>
      <BaseForm onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-info" aria-hidden />
            <h3 className="text-base font-semibold text-foreground">Período Financeiro</h3>
          </div>

          <div className="bg-info/5 border border-info/20 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Info className="size-4 text-info mt-0.5 flex-shrink-0" aria-hidden />
              <div className="text-sm text-info">
                <p className="font-medium mb-1">Como funciona o período financeiro?</p>
                <p className="text-info/80">
                  Você fecha o período quando quiser, por exemplo no dia em que o salário cai. A
                  data prevista é só uma estimativa e pode ser ajustada depois.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BaseDatePicker
              control={form.control}
              name="startDate"
              label="Início do período atual"
              maxDate={parseISO(today)}
              {...years}
            />
            <BaseDatePicker
              control={form.control}
              name="expectedLastDay"
              label="Fim previsto"
              minDate={minExpected}
              {...years}
            />
          </div>

          <div className="bg-income/5 border border-income/20 rounded-lg p-4 text-sm">
            <p className="font-medium mb-1">E o seu salário?</p>
            <p className="text-muted-foreground">
              Depois, cadastre o salário como transação recorrente de entrada no dia em que ele cai.
              Assim ele já aparece previsto no Saldo Livre antes de entrar na conta, e o extrato
              importado confirma o valor sem duplicar.
            </p>
          </div>
        </div>

        <BaseButton
          type="submit"
          className="w-full"
          isLoading={isPending}
          loadingText="Salvando..."
        >
          Salvar configurações
        </BaseButton>
      </BaseForm>
    </Form>
  );
};
