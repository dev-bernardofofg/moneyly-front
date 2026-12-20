'use client';

import { ACCOUNT_NAME_MAX_LENGTH } from '@/schemas/form-limits.constant';
import { BaseForm } from '@/components/forms/base-form';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseInput } from '@/components/forms/base-input';
import { BaseSelect } from '@/components/forms/base-select';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { Form } from '@/components/ui/form';
import {
  getGetAccountsQueryKey,
  usePostAccounts,
  usePutAccountsId,
} from '@/api/generated/hooks/accounts/accounts';
import { getGetTransactionsQueryKey } from '@/api/generated/hooks/transactions/transactions';
import { freeBalanceQueryKeys } from '@/api/free-balance-query-keys';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import { AccountDefaultValues, AccountSchema } from '@/schemas/account.schema';
import type { UpsertAccountFormProps } from '@/types/forms.type';
import type { AccountFormValues } from '@/types/schemas.type';
import type { PutAccountsIdMutationRequest } from '@/api/generated/types/PutAccountsId';

const DAYS = Array.from({ length: 31 }, (_, i) => ({ label: String(i + 1), value: i + 1 }));

export const UpsertAccountForm = ({ account }: UpsertAccountFormProps) => {
  const isUpdate = !!account;
  const savedBalanceDate = account?.openingBalanceDate
    ? FN_UTILS_DATE.formatInBusinessTZ(account.openingBalanceDate, 'yyyy-MM-dd')
    : '';
  let closingDay: number | undefined;
  if (account?.closingDay != null) closingDay = account.closingDay;
  let dueDay: number | undefined;
  if (account?.dueDay != null) dueDay = account.dueDay;

  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<AccountFormValues>({
      schema: AccountSchema,
      defaultValues: account
        ? {
            name: account.name,
            type: account.type,
            closingDay,
            dueDay,
            creditLimit: FN_UTILS_STRING.formatCentsToMoneyInput(account.creditLimit),
            openingBalance: account.openingBalanceDate
              ? FN_UTILS_STRING.formatCentsToMoneyInput(account.openingBalance)
              : '',
            openingBalanceDate: savedBalanceDate,
            cdiPercent: account.cdiPercent != null ? String(account.cdiPercent) : '',
          }
        : AccountDefaultValues,
      // Mudar fechamento/vencimento move compras de período: Saldo Livre e lista mudam.
      invalidateKeys: [
        getGetAccountsQueryKey(),
        getGetTransactionsQueryKey(),
        ...freeBalanceQueryKeys(),
      ],
      errorFields: [
        'name',
        'closingDay',
        'dueDay',
        'creditLimit',
        'openingBalance',
        'openingBalanceDate',
        'cdiPercent',
      ],
      successMessage: {
        create: 'Conta criada com sucesso',
        update: 'Conta atualizada com sucesso',
      },
    });

  const createMutation = usePostAccounts({ mutation: { onSuccess: onCreated, onError } });
  const updateMutation = usePutAccountsId({ mutation: { onSuccess: onUpdated, onError } });

  const type = form.watch('type');
  const isCard = type === 'credit_card';
  const isSavings = type === 'savings';
  let namePlaceholder = 'Ex: Conta Nubank';
  if (isCard) namePlaceholder = 'Ex: Cartão Inter';
  if (isSavings) namePlaceholder = 'Ex: Caixinha Nubank';

  // Valor novo costuma ser o saldo de agora. Data escolhida à mão continua valendo.
  const suggestBalanceDate = (value: string) => {
    if (!value || form.getValues('openingBalanceDate') !== savedBalanceDate) return;
    form.setValue('openingBalanceDate', FN_UTILS_DATE.formatInBusinessTZ(new Date(), 'yyyy-MM-dd'));
    form.clearErrors('openingBalanceDate');
  };

  const handleForm = (values: AccountFormValues) => {
    const { name, type, creditLimit, openingBalance, openingBalanceDate } = values;
    // Campo vazio = sem limite.
    const limitCents = creditLimit ? FN_UTILS_STRING.formatMoneyInputToCents(creditLimit) : 0;
    const opening = openingBalanceDate
      ? {
          openingBalance: FN_UTILS_STRING.formatMoneyInputToCents(openingBalance || '0', true),
          openingBalanceDate,
        }
      : undefined;
    const cdiPercent = values.cdiPercent ? Number(values.cdiPercent) : undefined;

    if (isUpdate) {
      if (isCard) {
        updateMutation.mutate({
          id: account.id,
          data: {
            name,
            closingDay: values.closingDay,
            dueDay: values.dueDay,
            creditLimit: limitCents || null,
          },
        });
      } else {
        const data: PutAccountsIdMutationRequest = { name };
        if (opening) {
          data.openingBalance = opening.openingBalance;
          data.openingBalanceDate = opening.openingBalanceDate;
        } else if (account.openingBalanceDate) {
          // Data apagada remove o saldo inicial; o back zera o valor.
          data.openingBalanceDate = null;
        }
        if (isSavings) {
          // Campo apagado remove a estimativa de rendimento.
          data.cdiPercent = null;
          if (cdiPercent) data.cdiPercent = cdiPercent;
        }
        updateMutation.mutate({ id: account.id, data });
      }
    } else if (type === 'credit_card') {
      createMutation.mutate({
        data: {
          type,
          name,
          closingDay: values.closingDay!,
          dueDay: values.dueDay!,
          creditLimit: limitCents > 0 ? limitCents : undefined,
        },
      });
    } else if (type === 'savings') {
      createMutation.mutate({ data: { type, name, ...opening, cdiPercent } });
    } else {
      createMutation.mutate({ data: { type, name, ...opening } });
    }
  };

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleForm)}>
          {!isUpdate && (
            <BaseSelect
              control={form.control}
              name="type"
              label="Tipo"
              options={[
                { label: 'Cartão de crédito', value: 'credit_card' },
                { label: 'Conta corrente', value: 'checking' },
                { label: 'Caixinha', value: 'savings' },
              ]}
            />
          )}
          <BaseInput
            name="name"
            label="Nome"
            control={form.control}
            placeholder={namePlaceholder}
            maxLength={ACCOUNT_NAME_MAX_LENGTH}
            autoFocus
          />
          {isSavings && (
            <div className="space-y-2">
              <BaseInput
                control={form.control}
                name="cdiPercent"
                label="Rendimento (% do CDI)"
                type="number"
                placeholder="Ex.: 100"
              />
              <p className="text-xs text-muted-foreground">Opcional. Sem ele, não há estimativa</p>
            </div>
          )}
          {isCard && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <BaseSelect
                  control={form.control}
                  name="closingDay"
                  label="Fechamento"
                  options={DAYS}
                />
                <BaseSelect
                  control={form.control}
                  name="dueDay"
                  label="Vencimento"
                  options={DAYS}
                />
              </div>
              <div className="space-y-2">
                <BaseInput
                  name="creditLimit"
                  label="Limite (opcional)"
                  type="money"
                  placeholder="0,00"
                  control={form.control}
                />
                <p className="text-xs text-muted-foreground">
                  Compras do cartão contam no Saldo Livre do período em que a fatura vence.
                </p>
              </div>
            </div>
          )}
          {!isCard && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <BaseInput
                  name="openingBalance"
                  label="Saldo inicial"
                  type="money"
                  placeholder="0,00"
                  control={form.control}
                  allowNegative
                  onValueChange={suggestBalanceDate}
                />
                <BaseDatePicker
                  name="openingBalanceDate"
                  label="Data do saldo"
                  control={form.control}
                  disableFutureDates
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {isSavings
                  ? 'Quanto estava guardado no fim desse dia. Depois dele, só o dinheiro guardado e resgatado muda o saldo. A caixinha não entra no Saldo Livre.'
                  : 'Saldo no fim desse dia. Lançamentos até essa data já estão nele e não contam de novo no Saldo Livre.'}
              </p>
            </div>
          )}
          <DialogFormFooter
            submitLabel={isUpdate ? 'Atualizar' : 'Criar'}
            isLoading={isUpdate ? updateMutation.isPending : createMutation.isPending}
          />
        </BaseForm>
      </Form>
    </>
  );
};
