'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICheckInConfirmCardProps } from '@/types/routes-check-in.type';
import { SUMMARY_STATS } from './check-in.constant';
import {
  describeConfirmNote,
  describeSalaryPeriod,
  shortDay,
  summarizeImport,
  summaryFiles,
} from './check-in.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const CheckInConfirmCard = ({
  files,
  openCount,
  importing,
  canConfirm,
  salary,
  onConfirm,
}: ICheckInConfirmCardProps) => {
  const summary = summarizeImport(summaryFiles(files));
  const otherIncome = salary.rows
    .filter((row) => row.checked)
    .reduce((total, row) => total - row.item.amount, summary.income);
  const note = describeConfirmNote({ files, openCount, importing });
  const hasFiles = summary.fileCount > 0;

  let heading = `Lidos em ${summary.fileCount} arquivos`;
  if (summary.fileCount === 1) heading = 'Lidos em 1 arquivo';
  if (files.some((file) => file.status === 'done')) heading = 'Ainda não salvo';

  let action = 'Confirmar check-in';
  if (files.some((file) => file.status === 'confirmFailed')) action = 'Tentar de novo';

  return (
    // Sem glass: o backdrop-filter prenderia o botão fixo do celular dentro do cartão.
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6">
      {hasFiles ? (
        <>
          <div>
            <p className="text-[13px] font-medium text-muted-foreground">{heading}</p>
            <p className="text-[28px] font-semibold tabular-nums">
              {summary.read} {summary.read === 1 ? 'lançamento' : 'lançamentos'}
            </p>
          </div>

          <ul className="grid grid-cols-3 gap-2">
            {SUMMARY_STATS.map(({ key, label }) => (
              <li key={key} className="rounded-xl bg-card p-3">
                <p className="text-xl font-semibold tabular-nums">{summary[key]}</p>
                <p className="text-[13px] text-muted-foreground">{label}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <h2 className="text-[17px] font-semibold">Nada pronto para salvar ainda</h2>
      )}

      {salary.rows.length > 0 && (
        <div className="space-y-2">
          <p id="salary-title" className="text-sm font-semibold">
            Salário
          </p>
          <ul aria-labelledby="salary-title" className="space-y-2">
            {salary.rows.map(({ fileId, item, checked }, index) => {
              // Índice, não externalId: o de PDF tem espaços, e aria-describedby partiria o id em vários.
              const inputId = `salary-${index}`;
              return (
                <li key={`${fileId}:${item.externalId}`} className="flex items-start gap-3 text-sm">
                  <input
                    id={inputId}
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    checked={checked}
                    disabled={importing}
                    aria-describedby={checked ? `${inputId}-period` : undefined}
                    onChange={(event) =>
                      salary.onChange(fileId, item.externalId, event.target.checked)
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={inputId} className="flex justify-between gap-3">
                      {/* A data fica fora do truncate: é ela que separa duas entradas iguais. */}
                      <span className="flex min-w-0 gap-1 font-medium">
                        <span className="truncate">{item.title}</span>
                        <span className="shrink-0">· {shortDay(item.date)}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-income-strong">
                        + {money(item.amount)}
                      </span>
                    </label>
                    {checked && item.salaryOf && (
                      <p id={`${inputId}-period`} className="text-[13px] text-muted-foreground">
                        {describeSalaryPeriod(item.salaryOf)}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {hasFiles && (
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Outras entradas</dt>
            <dd className="font-semibold tabular-nums text-income-strong">
              + {money(otherIncome)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Saídas</dt>
            <dd className="font-semibold tabular-nums">− {money(summary.expense)}</dd>
          </div>
        </dl>
      )}

      <div className="max-md:fixed max-md:inset-x-0 max-md:bottom-[68px] tablet:max-md:bottom-0 tablet:max-md:left-[var(--sidebar-offset,0px)] max-md:z-10 max-md:border-t max-md:border-border max-md:bg-card/90 max-md:p-3 max-md:backdrop-blur">
        <BaseButton
          type="button"
          className="h-11 w-full"
          isLoading={importing}
          disabled={!canConfirm || importing}
          onClick={onConfirm}
        >
          {action}
        </BaseButton>
      </div>
      {note && <p className="text-center text-[13px] text-muted-foreground">{note}</p>}
    </section>
  );
};
