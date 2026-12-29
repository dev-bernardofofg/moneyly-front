import { DialogFormFooter } from '@/components/forms/dialog-form-footer';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '@/schemas/form-limits.constant';
import { BaseDatePicker } from '@/components/forms/base-date-picker';
import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { BaseSelect } from '@/components/forms/base-select';
import { BaseTextarea } from '@/components/forms/base-textarea';
import { TagsField } from '@/components/forms/tags-field';
import { useAccounts } from '@/hooks/use-accounts';
import { changedAccountId } from './account-field.helpers';
import { useIdempotencyKey } from '@/hooks/use-idempotency-key';
import { useUpsertDialog } from '@/hooks/use-upsert-dialog';
import { FN_UTILS_STRING } from '@/lib/string';
import { Form } from '@/components/ui/form';
import { ChevronDown, ChevronUp, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller } from 'react-hook-form';
import { cn } from '@/lib/utils';
import type { RecurringTransaction } from '@/api/generated';
import type { PutTransactionsIdBody } from '@/api/generated/hooks/moneylyAPI.schemas';
import { useGetRecurringTransactions } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { useGetCategories } from '@/api/generated/hooks/categories/categories';
import { transactionDataQueryKeys } from '@/api/transaction-data-query-keys';
import { categoryOptions } from '@/lib/category-options';
import type { Option } from '@/types/components-forms.type';
import {
  usePostTransactionsCreate,
  usePutTransactionsId,
} from '@/api/generated/hooks/transactions/transactions';
import {
  getUpsertTransactionDefaultValues,
  UpsertTransactionSchema,
} from '@/schemas/transaction.schema';
import type { ISalaryChoiceState, IUpsertTransactionFormProps } from '@/types/forms.type';
import type { UpsertTransactionFormValues } from '@/types/schemas.type';
import {
  isSalaryTransaction,
  pickSalaryRecurrence,
  salaryLinkOf,
  transactionToFormValues,
} from './upsert-transaction.form.helpers';
import {
  RECURRING_FOR_SALARY,
  SALARY_CHECKBOX_ID,
  TAGS_FIELD_ID,
} from './upsert-transaction.form.constant';

export const UpsertTransactionForm = ({ transaction }: IUpsertTransactionFormProps) => {
  const { form, onCreated, onUpdated, onError, DialogCloseHidden } =
    useUpsertDialog<UpsertTransactionFormValues>({
      schema: UpsertTransactionSchema,
      defaultValues: transaction
        ? transactionToFormValues(transaction)
        : getUpsertTransactionDefaultValues(),
      invalidateKeys: transactionDataQueryKeys(),
      errorFields: ['title', 'amount', 'type', 'category', 'date', 'description'],
      successMessage: {
        create: 'Transação criada com sucesso',
        update: 'Transação atualizada com sucesso',
      },
    });

  const { data: categories, isLoading: isLoadingCategories } = useGetCategories();
  const { postableOptions: accountOptions, isLoading: isLoadingAccounts } = useAccounts();
  // Sem a lista não dá para saber se a atual está oculta.
  let categoryChoices: Option[] = [];
  if (categories) categoryChoices = categoryOptions(categories.data, transaction?.category);

  // Só na edição: marcar o salário muda o período de uma entrada que já existe.
  const { data: recurringData } = useGetRecurringTransactions(RECURRING_FOR_SALARY, {
    query: { enabled: Boolean(transaction) },
  });
  let recurrences: RecurringTransaction[] = [];
  if (recurringData?.data != null) recurrences = recurringData.data;
  const salaryId = pickSalaryRecurrence(recurrences)?.id;
  // Guardada com o id: o formulário é reaproveitado, e a escolha de uma transação não vale para
  // a seguinte. Sem escolha, vale o que está gravado.
  const [salaryChoice, setSalaryChoice] = useState<ISalaryChoiceState | null>(null);
  let isSalary = transaction ? isSalaryTransaction(transaction, salaryId) : false;
  if (transaction && salaryChoice?.transactionId === transaction.id) isSalary = salaryChoice.value;
  const canBeSalary =
    Boolean(transaction) && salaryId !== undefined && form.watch('type') === 'income';

  const idempotency = useIdempotencyKey();
  const { mutate: createTransaction, isPending } = usePostTransactionsCreate({
    mutation: {
      onSuccess: () => {
        idempotency.renew();
        onCreated();
      },
      onError,
    },
  });

  const { mutate: updateTransaction, isPending: isUpdating } = usePutTransactionsId({
    mutation: { onSuccess: onUpdated, onError },
  });

  const handleUpsertTransaction = (data: UpsertTransactionFormValues) => {
    let description = '';
    if (data.description != null) description = data.description;

    const payload = {
      title: data.title,
      type: data.type,
      amount: FN_UTILS_STRING.formatMoneyInputToCents(data.amount),
      category: data.category,
      accountId: data.accountId || undefined,
      description,
      tags: data.tags,
      date: data.date,
    };
    if (transaction) {
      const update: PutTransactionsIdBody = {
        ...payload,
        accountId: changedAccountId(data.accountId, transaction.accountId) || undefined,
      };
      const salaryLink = salaryLinkOf({ type: data.type, isSalary }, transaction, salaryId);
      if (salaryLink !== undefined) update.recurringTransactionId = salaryLink;
      updateTransaction({ id: transaction.id, data: update });
    } else {
      createTransaction({ data: { ...payload, idempotencyKey: idempotency.keyFor(payload) } });
    }
  };

  const [showMore, setShowMore] = useState(!!transaction);
  const [tagText, setTagText] = useState('');

  useEffect(() => {
    if (transaction) {
      form.reset(transactionToFormValues(transaction));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowMore(true);
    }
  }, [transaction, form]);

  return (
    <>
      <DialogCloseHidden />
      <Form {...form}>
        <BaseForm onSubmit={form.handleSubmit(handleUpsertTransaction)}>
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
                      : 'border-expense/60 bg-expense/5'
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
          <BaseInput
            control={form.control}
            name="amount"
            label="Valor"
            type="money"
            placeholder="0,00"
            autoFocus
          />
          <BaseInput
            control={form.control}
            name="title"
            label="Título"
            placeholder="Ex: Mercado"
            maxLength={TITLE_MAX_LENGTH}
          />
          <BaseSelect
            control={form.control}
            name="category"
            label="Categoria"
            isLoading={isLoadingCategories}
            emptyMessage="Nenhuma categoria. Crie em Categorias."
            options={categoryChoices}
          />

          <BaseSelect
            control={form.control}
            name="accountId"
            label="Conta ou cartão"
            placeholder="Conta padrão"
            isLoading={isLoadingAccounts}
            options={accountOptions}
          />

          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {showMore ? (
              <>
                <ChevronUp className="size-4" />
                Menos opções
              </>
            ) : (
              <>
                <ChevronDown className="size-4" />
                Mais opções
              </>
            )}
          </button>

          {showMore && (
            <div className="space-y-1">
              <BaseTextarea
                control={form.control}
                name="description"
                label="Descrição"
                maxLength={DESCRIPTION_MAX_LENGTH}
              />
              <Controller
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <div className="space-y-2 pb-2">
                    <label
                      htmlFor={TAGS_FIELD_ID}
                      className="block text-sm font-medium text-muted-foreground"
                    >
                      Tags
                    </label>
                    <TagsField
                      id={TAGS_FIELD_ID}
                      value={field.value}
                      onChange={field.onChange}
                      text={tagText}
                      onTextChange={setTagText}
                    />
                  </div>
                )}
              />
              <BaseDatePicker control={form.control} name="date" label="Data" />
            </div>
          )}

          {canBeSalary && (
            <div className="flex items-start gap-3">
              <input
                id={SALARY_CHECKBOX_ID}
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-primary"
                checked={isSalary}
                aria-describedby={`${SALARY_CHECKBOX_ID}-hint`}
                onChange={(event) =>
                  setSalaryChoice({ transactionId: transaction!.id, value: event.target.checked })
                }
              />
              <div>
                <label htmlFor={SALARY_CHECKBOX_ID} className="block text-sm font-medium">
                  É meu salário
                </label>
                <p id={`${SALARY_CHECKBOX_ID}-hint`} className="text-[13px] text-muted-foreground">
                  Conta no período que ele paga, não no dia em que caiu
                </p>
              </div>
            </div>
          )}

          <DialogFormFooter
            submitLabel={transaction ? 'Atualizar transação' : 'Criar transação'}
            isLoading={isPending || isUpdating}
          />
        </BaseForm>
      </Form>
    </>
  );
};
