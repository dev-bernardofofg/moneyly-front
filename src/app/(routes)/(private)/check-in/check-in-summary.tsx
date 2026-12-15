'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CheckInSummaryProps } from '@/types/routes-check-in.type';
import { includedFiles, summarizeImport } from './check-in.helpers';
import { CheckInOpenBills } from './check-in-open-bills';
import { CheckInSalary } from './check-in-salary';
import { CheckInSavings } from './check-in-savings';

const money = FN_UTILS_NUMBERS.formatCurrency;

const STAT_LABELS = [
  { key: 'auto', label: 'classificados automaticamente' },
  { key: 'reviewed', label: 'revisados por você' },
  { key: 'ignored', label: 'já existiam e foram ignorados' },
] as const;

export const CheckInSummary = ({
  files,
  nameById,
  before,
  importing,
  salary,
  savings,
  openBills,
  onConfirm,
  onBack,
}: CheckInSummaryProps) => {
  const summary = summarizeImport(includedFiles(files));
  const period = [summary.from, summary.through]
    .filter(Boolean)
    .map((date) => FN_UTILS_DATE.formatInBusinessTZ(date!, 'dd/MM'))
    .join(' a ');
  const failures = files.filter((file) => file.error);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="text-[13px] font-medium text-muted-foreground">Resumo da importação</p>
          <p className="mt-1 text-[28px] font-semibold">
            {summary.read} {summary.read === 1 ? 'lançamento lido' : 'lançamentos lidos'}
          </p>
          <p className="text-sm text-muted-foreground">
            de {summary.fileCount} {summary.fileCount === 1 ? 'arquivo' : 'arquivos'}
            {period && ` · ${period}`}
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {STAT_LABELS.map(({ key, label }) => (
              <li key={key} className="rounded-xl bg-muted p-4">
                <p className="text-[28px] font-semibold tabular-nums">{summary[key]}</p>
                <p className="text-[13px] text-muted-foreground">{label}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[17px] font-semibold">Por conta</h2>
          <ul>
            {summary.byAccount.map((account) => (
              <li
                key={account.accountId}
                className="mt-4 flex items-center gap-3 border-t border-border pt-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">
                    {nameById.get(account.accountId)}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {account.count} {account.count === 1 ? 'lançamento' : 'lançamentos'}
                  </p>
                </div>
                <div className="text-right text-sm tabular-nums">
                  {account.income > 0 && (
                    <p className="font-semibold text-income-strong">+ {money(account.income)}</p>
                  )}
                  {account.expense > 0 && (
                    <p className="font-semibold text-expense-strong">− {money(account.expense)}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {salary.rows.length > 0 && <CheckInSalary {...salary} disabled={importing} />}

        {savings.accounts.length > 0 && <CheckInSavings {...savings} disabled={importing} />}

        {openBills.cards.length > 0 && <CheckInOpenBills {...openBills} disabled={importing} />}

        {summary.ignored > 0 && (
          <section className="rounded-2xl border border-border bg-card px-5 py-4">
            <p className="text-[15px] font-medium">
              {summary.ignored}{' '}
              {summary.ignored === 1 ? 'duplicado ignorado' : 'duplicados ignorados'}
            </p>
            <p className="text-[13px] text-muted-foreground">
              Já existiam no Moneyly. Nada foi lançado duas vezes.
            </p>
          </section>
        )}

        {failures.length > 0 && (
          <ul className="space-y-1" aria-label="Avisos dos arquivos">
            {failures.map((file) => (
              <li key={file.id} role="alert" className="text-sm text-expense-strong">
                {file.source.name}: {file.error}
              </li>
            ))}
          </ul>
        )}
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-highlight p-5 md:p-6">
        <p className="text-[13px] font-medium text-muted-foreground">Saldo Livre hoje</p>
        <p className="text-4xl font-semibold leading-none tracking-[-0.02em] tabular-nums md:text-5xl">
          {before === null ? '—' : money(before)}
        </p>
        <p className="text-sm text-muted-foreground">antes de confirmar o check-in</p>
        <dl className="flex flex-col gap-3 rounded-xl bg-card p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Entradas lidas</dt>
            <dd className="font-semibold tabular-nums text-income-strong">
              + {money(summary.income)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Saídas lidas</dt>
            <dd className="font-semibold tabular-nums text-expense-strong">
              − {money(summary.expense)}
            </dd>
          </div>
        </dl>
        <div className="max-md:fixed max-md:inset-x-0 max-md:bottom-[68px] max-md:z-10 max-md:border-t max-md:border-border max-md:bg-card/90 max-md:p-3 max-md:backdrop-blur">
          <BaseButton
            type="button"
            className="h-11 w-full"
            isLoading={importing}
            disabled={importing}
            onClick={onConfirm}
          >
            Confirmar check-in
          </BaseButton>
        </div>
        <BaseButton
          type="button"
          variant="outline"
          className="h-11 w-full"
          disabled={importing}
          onClick={onBack}
        >
          Voltar e revisar
        </BaseButton>
        <p className="text-center text-[13px] text-muted-foreground">
          Nada é salvo até você confirmar.
        </p>
      </section>
    </div>
  );
};
