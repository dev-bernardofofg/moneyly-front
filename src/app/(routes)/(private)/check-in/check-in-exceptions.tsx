'use client';

import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ExceptionsCardProps, ImportRowState } from '@/types/routes-check-in.type';
import { accountIdOf, describeSalaryPeriod, listExceptions } from './check-in.helpers';
import { ImportCategoryPicker } from './import-category-picker';

export const ExceptionsCard = ({
  files,
  nameById,
  disabled,
  onChooseCategory,
  onChooseMode,
  onChooseSalary,
}: ExceptionsCardProps) => {
  const exceptions = listExceptions(files);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Revisar exceções</h2>
        <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs font-medium text-muted-foreground">
          {exceptions.length} {exceptions.length === 1 ? 'item' : 'itens'}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {exceptions.length > 0
          ? 'Só o que o Moneyly não soube classificar. O resto entra sozinho.'
          : 'Nenhuma exceção: o Moneyly classificou tudo sozinho.'}
      </p>

      {exceptions.length > 0 && (
        <ul aria-label="Exceções">
          {exceptions.map(({ file, item, row }, index) => {
            const isDuplicate = item.status === 'possible_duplicate';
            const isTransfer = item.status === 'transfer';
            const accountName = nameById.get(accountIdOf(file));
            let otherAccountName: string | undefined;
            if (item.transferOf) otherAccountName = nameById.get(item.transferOf.accountId);
            let reason = 'Sem categoria definida. Se não escolher, fica em Outros.';
            if (isDuplicate) reason = 'Parece um lançamento que já está no app.';
            if (isTransfer) {
              reason = 'Parece uma transferência entre suas contas.';
              if (otherAccountName) reason = `Parece uma transferência com ${otherAccountName}.`;
            }
            let matchMode: ImportRowState['mode'] | null = null;
            let matchLabel = '';
            if (isDuplicate) {
              matchMode = 'link';
              matchLabel = 'Vincular ao lançamento';
            }
            if (isTransfer) {
              matchMode = 'transfer';
              matchLabel = 'Registrar como transferência';
            }
            return (
              <li
                key={`${file.id}-${item.externalId}`}
                className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-4"
              >
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-[15px] font-medium">{item.title}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {[FN_UTILS_DATE.formatInBusinessTZ(item.date, 'dd/MM'), accountName]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="text-xs text-muted-foreground">{reason}</p>
                </div>
                <p
                  className={cn(
                    'font-semibold tabular-nums',
                    item.type === 'expense' ? 'text-expense-strong' : 'text-income-strong'
                  )}
                >
                  {item.type === 'expense' ? '−' : '+'}{' '}
                  {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
                </p>
                <div className="w-full space-y-2 sm:w-auto sm:min-w-[11rem]">
                  {matchMode && (
                    <fieldset className="space-y-1 text-sm" disabled={disabled}>
                      <legend className="sr-only">Como tratar {item.title}</legend>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`${file.id}-${item.externalId}`}
                          checked={row.mode === matchMode}
                          onChange={() => onChooseMode(file.id, item.externalId, matchMode)}
                        />
                        {matchLabel}
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`${file.id}-${item.externalId}`}
                          checked={row.mode === 'create'}
                          onChange={() => onChooseMode(file.id, item.externalId, 'create')}
                        />
                        Criar novo lançamento
                      </label>
                    </fieldset>
                  )}
                  {row.mode === 'create' && (
                    <ImportCategoryPicker
                      label={item.title}
                      value={row.categoryId}
                      disabled={disabled}
                      onChange={(categoryId) => onChooseCategory(file.id, item.title, categoryId)}
                    />
                  )}
                  {/* Transferência recusada vira entrada comum, e ela pode ser o salário. */}
                  {isTransfer && row.mode === 'create' && item.salaryOf && (
                    <div className="text-sm">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-primary"
                          checked={row.salary}
                          disabled={disabled}
                          aria-describedby={row.salary ? `exception-salary-${index}` : undefined}
                          onChange={(event) =>
                            onChooseSalary(file.id, item.externalId, event.target.checked)
                          }
                        />
                        Conta como salário
                        <span className="sr-only">: {item.title}</span>
                      </label>
                      {row.salary && (
                        <p
                          id={`exception-salary-${index}`}
                          className="text-xs text-muted-foreground"
                        >
                          {describeSalaryPeriod(item.salaryOf)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
