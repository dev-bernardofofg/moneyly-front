'use client';

import { savingsBalance } from '@/components/cards/savings-yield.helpers';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICheckInSavingsProps } from '@/types/routes-check-in.type';
import { CheckInMoneyInput } from './check-in-money-input';
import { SAVINGS_HINT } from './check-in.constant';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const CheckInSavings = ({ accounts, values, disabled, onChange }: ICheckInSavingsProps) => (
  <section className="rounded-2xl border glass p-5">
    <h2 className="text-[17px] font-semibold">Caixinhas</h2>
    <p className="text-[13px] text-muted-foreground">Opcional. Confira com o app do banco</p>
    <ul>
      {accounts.map((account) => {
        const estimated = savingsBalance(account);
        const inputId = `savings-balance-${account.id}`;
        return (
          <li key={account.id} className="mt-4 space-y-2 border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p id={`${inputId}-name`} className="truncate text-[15px] font-medium">
                {account.name}
              </p>
              {estimated != null && (
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  estimado {money(estimated)}
                </p>
              )}
            </div>
            <label id={`${inputId}-label`} htmlFor={inputId} className="block text-sm">
              Saldo bruto no banco hoje
            </label>
            <p id={`${inputId}-hint`} className="text-[13px] text-muted-foreground">
              {SAVINGS_HINT}
            </p>
            <CheckInMoneyInput
              id={inputId}
              labelledBy={`${inputId}-label ${inputId}-name`}
              describedBy={`${inputId}-hint`}
              disabled={disabled}
              value={values[account.id] || ''}
              onChange={(value) => onChange(account.id, value)}
            />
          </li>
        );
      })}
    </ul>
  </section>
);
