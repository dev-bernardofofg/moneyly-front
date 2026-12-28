import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICheckInExceptionRowProps } from '@/types/routes-check-in.type';
import { Check } from 'lucide-react';
import { useId } from 'react';
import { CheckInChoice } from './check-in-choice';
import {
  accountIdOf,
  choiceOptions,
  describeException,
  describeSalaryPeriod,
  isOpenException,
} from './check-in.helpers';
import { ImportCategoryPicker } from './import-category-picker';

export const CheckInExceptionRow = ({
  exception,
  nameById,
  disabled,
  onChooseCategory,
  onChooseMode,
  onChooseSalary,
}: ICheckInExceptionRowProps) => {
  const periodId = useId();
  const { file, item, row } = exception;
  const isOpen = isOpenException(item, row);
  const isTransfer = item.status === 'transfer';
  // Aceitar apaga o lançamento da outra conta: sem resposta, nada pode parecer escolhido.
  const isUnanswered = isTransfer && !row.modeTouched;
  const createsEntry = row.mode === 'create' && !isUnanswered;
  const options = choiceOptions(item);
  const meta = [
    FN_UTILS_DATE.formatInBusinessTZ(item.date, 'dd/MM'),
    nameById.get(accountIdOf(file)),
    describeException(exception, nameById),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border py-2.5">
      <span
        aria-hidden
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-input dark:border-warn',
          !isOpen && 'border-primary bg-primary text-primary-foreground dark:border-primary'
        )}
      >
        {!isOpen && <Check className="size-3" strokeWidth={3} />}
      </span>

      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm font-medium">
          <span className="sr-only">{isOpen ? 'Em aberto:' : 'Resolvido:'}</span> {item.title}
        </p>
        <p className="text-[13px] text-muted-foreground">{meta}</p>
      </div>

      <p
        className={cn(
          'text-sm font-semibold tabular-nums',
          item.type === 'expense' ? 'text-expense-strong' : 'text-income-strong'
        )}
      >
        {item.type === 'expense' ? '−' : '+'} {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
      </p>

      <div className="flex w-full flex-wrap items-center gap-2 md:ml-auto md:w-auto md:justify-end">
        {options.length > 0 && (
          <CheckInChoice
            title={item.title}
            options={options}
            value={isUnanswered ? null : row.mode}
            disabled={disabled}
            onChange={(mode) => onChooseMode(file.id, item.externalId, mode)}
          />
        )}
        {createsEntry && (
          <ImportCategoryPicker
            label={item.title}
            value={row.categoryId}
            isOpen={isOpen}
            disabled={disabled}
            onChange={(categoryId) => onChooseCategory(file.id, item.title, categoryId)}
          />
        )}
      </div>

      {/* Transferência recusada vira entrada comum, e ela pode ser o salário. */}
      {isTransfer && createsEntry && item.salaryOf && (
        <div className="flex w-full flex-wrap items-center gap-x-2 text-[13px] md:justify-end">
          <label className="flex min-h-11 items-center gap-2 md:min-h-6">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              checked={row.salary}
              disabled={disabled}
              aria-describedby={row.salary ? periodId : undefined}
              onChange={(event) => onChooseSalary(file.id, item.externalId, event.target.checked)}
            />
            Conta como salário
            <span className="sr-only">: {item.title}</span>
          </label>
          {row.salary && (
            <p id={periodId} className="text-muted-foreground">
              {describeSalaryPeriod(item.salaryOf)}
            </p>
          )}
        </div>
      )}
    </li>
  );
};
