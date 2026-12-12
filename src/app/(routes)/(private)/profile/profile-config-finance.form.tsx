'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseForm } from '@/components/forms/base-form';
import { BaseSelect } from '@/components/forms/base-select';
import { useAuth } from '@/contexts/auth-provider';
import { FN_UTILS_DATE } from '@/lib/date';
import { Form } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getGetUserFinancialPeriodsQueryKey,
  getGetUserMeQueryKey,
  usePutUserIncomeAndPeriod,
} from '@/api/generated/hooks/user/user';
import type {
  ProfileConfigFinanceFormProps,
  ProfileConfigFinanceFormValues,
} from '@/types/routes-profile.type';
import { profileConfigFinanceFormSchema } from './profile-config-finance.schema';
import { previewCurrentPeriod } from './profile-period-preview.helpers';

export const ProfileConfigFinanceForm = ({ defaultValues }: ProfileConfigFinanceFormProps) => {
  const { updateUser, user } = useAuth();
  const queryClient = useQueryClient();

  const form = useForm<ProfileConfigFinanceFormValues>({
    resolver: zodResolver(profileConfigFinanceFormSchema),
    defaultValues: {
      financialDayStart: defaultValues.financialDayStart!,
      financialDayEnd: defaultValues.financialDayEnd!,
    },
  });

  const [today] = useState(() => FN_UTILS_DATE.today());
  const [startDay, endDay] = useWatch({
    control: form.control,
    name: ['financialDayStart', 'financialDayEnd'],
  });
  const periodPreview = previewCurrentPeriod(Number(startDay), Number(endDay), today);

  const { mutate: updateProfile } = usePutUserIncomeAndPeriod({
    mutation: {
      onSuccess: (_, variables) => {
        toast.success('Configurações atualizadas com sucesso');
        const next = variables.data;
        if (user && next) {
          updateUser({
            ...user,
            financialDayEnd: Number(next.financialDayEnd),
            financialDayStart: Number(next.financialDayStart),
          });
        }
        form.reset(form.getValues());
        queryClient.invalidateQueries({ queryKey: getGetUserMeQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUserFinancialPeriodsQueryKey() });
      },
      onError: () => {
        toast.error('Erro ao atualizar configurações');
      },
    },
  });

  const onSubmit = (data: ProfileConfigFinanceFormValues) => {
    if (!form.formState.isDirty) {
      toast.info('Nenhuma alteração foi feita');
      return;
    }
    updateProfile({
      data: {
        financialDayStart: Number(data.financialDayStart),
        financialDayEnd: Number(data.financialDayEnd),
      },
    });
  };

  return (
    <Form {...form}>
      <BaseForm onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3.5">
          <BaseSelect
            control={form.control}
            label="Dia de início"
            name="financialDayStart"
            type="full-date"
          />

          <BaseSelect
            control={form.control}
            label="Dia de fim"
            name="financialDayEnd"
            type="full-date"
          />
        </div>

        {periodPreview && (
          <p className="inline-flex h-[30px] w-fit items-center rounded-full bg-highlight px-3.5 text-[13px] text-primary-strong">
            Período atual: <span className="ml-1 font-medium tabular-nums">{periodPreview}</span>
          </p>
        )}

        <BaseButton
          type="submit"
          className="h-11 w-full sm:h-10 sm:w-fit"
          disabled={!form.formState.isDirty}
        >
          Salvar
        </BaseButton>
      </BaseForm>
    </Form>
  );
};
