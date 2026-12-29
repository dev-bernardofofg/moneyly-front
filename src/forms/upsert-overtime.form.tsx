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
import { BlockError } from '@/components/states/block-error';
import { useCompanies } from '@/hooks/use-companies';
import {
  getGetOvertimeQueryKey,
  getGetOvertimeSummaryQueryKey,
  usePostOvertime,
  usePutOvertimeId,
} from '@/api/generated/hooks/overtime/overtime';
import { overtimeRange, UpsertOvertimeSchema } from '@/schemas/overtime.schema';
import { formatHoursShort } from '@/app/(routes)/(private)/overtime/overtime.helpers';
import { MINUTES_PER_HOUR } from '@/app/(routes)/(private)/overtime/overtime.constant';
import type { PostOvertimeBody } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { IUpsertOvertimeFormProps } from '@/types/forms.type';
import type { UpsertOvertimeFormValues } from '@/types/schemas.type';
import {
  calcHours,
  companyOptions,
  getOvertimeInitialValues,
  previewAmount,
  previewRate,
} from './upsert-overtime.form.helpers';

const FIELDS = ['companyId', 'description', 'date', 'start', 'end'] as const;

export const UpsertOvertimeForm = ({ overtimeRecord, defaultDate }: IUpsertOvertimeFormProps) => {
  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<UpsertOvertimeFormValues>({
      schema: UpsertOvertimeSchema,
      defaultValues: getOvertimeInitialValues({ record: overtimeRecord, defaultDate }),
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

  const {
    companies,
    isLoading: isLoadingCompanies,
    hasError: companiesFailed,
    isRetrying: isRetryingCompanies,
    retry: retryCompanies,
  } = useCompanies();
  const options = companyOptions({ companies, record: overtimeRecord?.company });
  // Na falha sem empresa do registro, sobra só o aviso: o envio falharia sem campo para avisar.
  const showCompanySelect = !companiesFailed || options.length > 0;
  const hours = calcHours(date, start, end);
  const preview = previewRate({
    record: overtimeRecord,
    company: companies?.find((company) => company.id === companyId),
    companyId,
  });
  let rateSource = 'valor atual da empresa';
  if (preview?.isFrozen) rateSource = 'valor deste registro';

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

    const payload: PostOvertimeBody = {
      companyId: data.companyId,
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
          {showCompanySelect && (
            <BaseSelect
              control={form.control}
              name="companyId"
              label="Empresa"
              isLoading={isLoadingCompanies && !companiesFailed}
              emptyMessage="Nenhuma empresa. Cadastre em Gerenciar empresas."
              options={options}
            />
          )}
          {companiesFailed && (
            <BlockError
              message="Não foi possível carregar as empresas."
              onRetry={retryCompanies}
              isRetrying={isRetryingCompanies}
              className="py-0"
            />
          )}
          {showCompanySelect && (
            <>
              <div>
                <BaseShiftPicker
                  control={form.control}
                  dateName="date"
                  startName="start"
                  endName="end"
                />
                {/* A região fica sempre montada: criada junto com o texto, o leitor não anuncia. */}
                <div aria-live="polite" aria-atomic="true">
                  {hours !== null && preview !== null && (
                    <div className="mt-3 rounded-xl border border-border bg-highlight px-3 py-2 tabular-nums">
                      <p className="text-xl font-semibold text-foreground">
                        {`${formatHoursShort(Math.round(hours * MINUTES_PER_HOUR))} = ${FN_UTILS_NUMBERS.formatCurrency(previewAmount(hours, preview.rate))}`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {`${FN_UTILS_NUMBERS.formatCurrency(preview.rate)}/h, ${rateSource}`}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <BaseInput
                control={form.control}
                name="description"
                label="Descrição (opcional)"
                placeholder="Ex: Sprint review extra"
                maxLength={DESCRIPTION_MAX_LENGTH}
              />
            </>
          )}
          <DialogFormFooter
            submitLabel={overtimeRecord ? 'Atualizar' : 'Registrar'}
            isLoading={isCreating || isUpdating}
            hideSubmit={!showCompanySelect}
          />
        </BaseForm>
      </Form>
    </>
  );
};
