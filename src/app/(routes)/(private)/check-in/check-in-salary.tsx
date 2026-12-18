'use client';

import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CheckInSalaryProps } from '@/types/routes-check-in.type';
import { SALARY_DAY_PATTERN } from './check-in.constant';

const money = FN_UTILS_NUMBERS.formatCurrency;
const day = (iso: string) => FN_UTILS_DATE.formatInBusinessTZ(iso, SALARY_DAY_PATTERN);

export const CheckInSalary = ({ rows, disabled, onChange }: CheckInSalaryProps) => (
  <section className="rounded-2xl border border-border bg-card p-5">
    <h2 className="text-[17px] font-semibold">Salário</h2>
    <p className="text-[13px] text-muted-foreground">
      Conta no período que ele paga, não no dia em que caiu
    </p>
    <ul>
      {rows.map(({ fileId, item, checked }, index) => {
        // Índice, não externalId: o de PDF tem espaços, e aria-describedby partiria o id em vários.
        const inputId = `salary-${index}`;
        return (
          <li
            key={`${fileId}:${item.externalId}`}
            className="mt-4 flex items-start gap-3 border-t border-border pt-4"
          >
            <input
              id={inputId}
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-primary"
              checked={checked}
              disabled={disabled}
              aria-describedby={checked ? `${inputId}-period` : undefined}
              onChange={(event) => onChange(fileId, item.externalId, event.target.checked)}
            />
            <div className="min-w-0 flex-1">
              <label htmlFor={inputId} className="block text-[15px] font-medium">
                {item.title} · {day(item.date)} · {money(item.amount)}
              </label>
              {checked && item.salaryOf && (
                <p id={`${inputId}-period`} className="text-[13px] text-muted-foreground">
                  conta no período de {day(item.salaryOf.periodStart)} a{' '}
                  {FN_UTILS_DATE.formatLastDay(item.salaryOf.periodEnd, SALARY_DAY_PATTERN)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);
