'use client';

import { TITLE_MAX_LENGTH } from '@/schemas/form-limits.constant';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { BaseSelect } from '@/components/forms/base-select';
import { useAccounts } from '@/hooks/use-accounts';
import { changedAccountId } from './account-field.helpers';
import { buildSharedPayload, installmentsHint } from './upsert-transaction-recurring.form.helpers';
import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { useIdempotencyKey } from '@/hooks/use-idempotency-key';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import { Form } from '@/components/ui/form';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { cn } from '@/lib/utils';
import type { Category } from '@/api/generated';
import {
  useGetCategories,
  useGetCategoriesHidden,
} from '@/api/generated/hooks/categories/categories';
import { categoryOptions, withUnnamedCategory } from '@/lib/category-options';
import type { Option } from '@/types/components-forms.type';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import {
  usePostRecurringTransactions,
  usePutRecurringTransactionsId,
} from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import {
  UpsertTransactionRecurringDefaultValues,
  UpsertTransactionRecurringSchema,
} from '@/schemas/transaction.schema';
import type { IUpsertTransactionRecurringFormProps } from '@/types/forms.type';
import type { UpsertTransactionRecurringFormValues } from '@/types/schemas.type';

const FREQUENCY_OPTIONS = [
  { label: 'Diária', value: 'daily' },
  { label: 'Semanal', value: 'weekly' },
  { label: 'Mensal', value: 'monthly' },
  { label: 'Anual', value: 'yearly' },
];

const DAY_OF_WEEK_OPTIONS = [
  { label: 'Domingo', value: '0' },
  { label: 'Segunda', value: '1' },
  { label: 'Terça', value: '2' },
  { label: 'Quarta', value: '3' },
  { label: 'Quinta', value: '4' },
  { label: 'Sexta', value: '5' },
  { label: 'Sábado', value: '6' },
];

const FIELDS = [
  'title',
  'amount',
  'type',
  'categoryId',
  'accountId',
  'frequency',
  'dayOfWeek',
  'dayOfMonth',
  'description',
  'totalInstallments',
  'startDate',
] as const;

export const UpsertTransactionRecurringForm = ({
  recurringTransaction,
  onSaved,
}: IUpsertTransactionRecurringFormProps) => {
  let accountId = '';
  if (recurringTransaction?.accountId != null) accountId = recurringTransaction.accountId;
  let description = '';
  if (recurringTransaction?.description != null) description = recurringTransaction.description;

  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<UpsertTransactionRecurringFormValues>({
      schema: UpsertTransactionRecurringSchema,
      defaultValues: recurringTransaction
        ? {
            type: recurringTransaction.type as 'income' | 'expense',
            title: recurringTransaction.title,
            amount: FN_UTILS_STRING.formatCentsToMoneyInput(recurringTransaction.amount),
            categoryId: recurringTransaction.categoryId,
            accountId,
            frequency: recurringTransaction.frequency as 'daily' | 'weekly' | 'monthly' | 'yearly',
            dayOfWeek:
              recurringTransaction.dayOfWeek != null ? String(recurringTransaction.dayOfWeek) : '',
            dayOfMonth:
              recurringTransaction.dayOfMonth != null
                ? String(recurringTransaction.dayOfMonth)
                : '',
            description,
            totalInstallments:
              recurringTransaction.totalInstallments != null
                ? String(recurringTransaction.totalInstallments)
                : '',
          }
        : UpsertTransactionRecurringDefaultValues,
      invalidateKeys: recurringDataQueryKeys(),
      errorFields: [...FIELDS],
      successMessage: {
        create: 'Transação recorrente criada com sucesso',
        update: 'Transação recorrente atualizada com sucesso',
      },
      onSaved,
    });

  const frequency = form.watch('frequency');

  const { data: categories, isLoading: isLoadingCategories } = useGetCategories();
  const { postableOptions: accountOptions, isLoading: isLoadingAccounts } = useAccounts();
  const { data: hidden, isLoading: isLoadingHidden } = useGetCategoriesHidden();
  // A recorrente só traz o id: a oculta é achada na lista de ocultas.
  let hiddenCurrent: Category | undefined;
  if (hidden) {
    hiddenCurrent = hidden.data.find(({ id }) => id === recurringTransaction?.categoryId);
  }
  let categoryChoices: Option[] = [];
  if (categories) categoryChoices = categoryOptions(categories.data, hiddenCurrent);
  // Sem as ocultas o nome se perde; sem a opção o Select fica em branco.
  if (categories && !hidden && recurringTransaction) {
    categoryChoices = withUnnamedCategory(categoryChoices, recurringTransaction.categoryId);
  }
  // Só a edição depende das ocultas.
  const isLoadingChoices =
    isLoadingCategories || (Boolean(recurringTransaction) && isLoadingHidden);

  const idempotency = useIdempotencyKey();
  const { mutate: createRecurring, isPending: isCreating } = usePostRecurringTransactions({
    mutation: {
      onSuccess: () => {
        idempotency.renew();
        onCreated();
      },
      onError,
    },
  });

  const { mutate: updateRecurring, isPending: isUpdating } = usePutRecurringTransactionsId({
    mutation: {
      onSuccess: onUpdated,
      onError,
    },
  });

  const handleSubmit = (data: UpsertTransactionRecurringFormValues) => {
    const sharedPayload = buildSharedPayload(data, Boolean(recurringTransaction));

    if (recurringTransaction) {
      updateRecurring({
        id: recurringTransaction.id,
        data: {
          ...sharedPayload,
          accountId: changedAccountId(data.accountId, recurringTransaction.accountId),
        },
      });
    } else {
      const createPayload = {
        ...sharedPayload,
        type: data.type,
        // Back exige ISO completo e reduz ao dia de SP: meia-noite UTC cairia no dia anterior.
        startDate:
          data.startDate && data.startDate > FN_UTILS_DATE.today()
            ? FN_UTILS_DATE.startOfBusinessDayISO(data.startDate)
            : undefined,
      };
      createRecurring({
        data: { ...createPayload, idempotencyKey: idempotency.keyFor(createPayload) },
      });
    }
  };

  const hasConditionalField = frequency === 'weekly' || frequency === 'monthly';

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleSubmit)}>
          <BaseInput
            control={form.control}
            name="title"
            label="Título"
            placeholder="Ex: Pagamento de aluguel"
            maxLength={TITLE_MAX_LENGTH}
            autoFocus
          />
          <div className="grid grid-cols-2 gap-2">
            <Controller
              control={form.control}
              name="type"
              render={({ field }) => (
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Tipo</span>
                  <div
                    className={cn(
                      'relative grid grid-cols-2 rounded-lg border overflow-hidden h-11 p-0.5 gap-0.5 transition-colors duration-300',
                      field.value === 'income'
                        ? 'border-income/60 bg-income/5'
                        : 'border-expense/60 bg-expense/5',
                      recurringTransaction && 'opacity-60 pointer-events-none'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => field.onChange('income')}
                      className={cn(
                        'relative flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-200',
                        field.value === 'income'
                          ? 'bg-income text-income-foreground'
                          : 'text-muted-foreground hover:text-foreground hover:bg-income/10'
                      )}
                    >
                      <TrendingUp className="size-4 shrink-0" />
                      Entrada
                    </button>
                    <button
                      type="button"
                      onClick={() => field.onChange('expense')}
                      className={cn(
                        'relative flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-200',
                        field.value === 'expense'
                          ? 'bg-expense text-expense-foreground'
                          : 'text-muted-foreground hover:text-foreground hover:bg-expense/10'
                      )}
                    >
                      <TrendingDown className="size-4 shrink-0" />
                      Saída
                    </button>
                  </div>
                </div>
              )}
            />
            <BaseSelect
              control={form.control}
              name="categoryId"
              label="Categoria"
              isLoading={isLoadingChoices}
              emptyMessage="Nenhuma categoria. Crie em Categorias."
              options={categoryChoices}
            />
            <BaseSelect
              control={form.control}
              name="accountId"
              label="Conta ou cartão"
              placeholder="Conta padrão"
              description="No cartão, cada cobrança conta no período em que a fatura vence."
              isLoading={isLoadingAccounts}
              options={accountOptions}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <BaseInput
              control={form.control}
              name="amount"
              label="Valor"
              type="money"
              placeholder="0,00"
            />
            <BaseInput
              control={form.control}
              name="totalInstallments"
              label="Parcelas"
              type="number"
              placeholder="Sem limite"
              description={installmentsHint(recurringTransaction)}
            />
          </div>
          {!recurringTransaction && (
            <BaseDatePicker
              control={form.control}
              name="startDate"
              label="Data de início"
              description="Vazio = começa hoje"
            />
          )}
          <div className={cn('grid gap-2', hasConditionalField ? 'grid-cols-2' : 'grid-cols-1')}>
            <BaseSelect
              control={form.control}
              name="frequency"
              label="Frequência"
              options={FREQUENCY_OPTIONS}
            />
            {frequency === 'weekly' && (
              <BaseSelect
                control={form.control}
                name="dayOfWeek"
                label="Dia da semana"
                options={DAY_OF_WEEK_OPTIONS}
              />
            )}
            {frequency === 'monthly' && (
              <BaseSelect
                control={form.control}
                name="dayOfMonth"
                label="Dia do mês"
                type="full-date"
              />
            )}
          </div>

          <DialogFormFooter
            submitLabel={recurringTransaction ? 'Atualizar' : 'Criar'}
            isLoading={isCreating || isUpdating}
            hideCancel={Boolean(onSaved)}
          />
        </BaseForm>
      </Form>
    </>
  );
};
