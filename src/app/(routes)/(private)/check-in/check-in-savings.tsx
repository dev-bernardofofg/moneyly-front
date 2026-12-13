'use client';

import { maskMoney } from '@/components/forms/base-input.helpers';
import { savingsBalance } from '@/components/cards/savings-yield.helpers';
import { Input } from '@/components/ui/input';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { CheckInSavingsProps } from '@/types/routes-check-in.type';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const CheckInSavings = ({ accounts, values, disabled, onChange }: CheckInSavingsProps) => (
  <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-[17px] font-semibold">Caixinhas</h2>
    <p className="text-[13px] text-muted-foreground">Opcional. Confira com o app do banco</p>
    <ul>
      {accounts.map((account) => {
        const estimated = savingsBalance(account);
        const inputId = `savings-balance-${account.id}`;
        return (
          <li key={account.id} className="mt-4 space-y-2 border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[15px] font-medium">{account.name}</p>
              {estimated != null && (
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  estimado {money(estimated)}
                </p>
              )}
            </div>
            <label htmlFor={inputId} className="block text-sm">
              Saldo bruto no banco hoje
            </label>
            <p id={`${inputId}-hint`} className="text-[13px] text-muted-foreground">
              Antes do imposto de renda. Não é o valor líquido
            </p>
            <div className="relative rounded-[10px] border border-border bg-card pl-8 focus-within:border-primary-strong focus-within:ring-[3px] focus-within:ring-primary-strong/30">
              <span
                aria-hidden
                className="absolute left-3 top-1/2 -translate-y-1/2 font-medium text-muted-foreground"
              >
                R$
              </span>
              <Input
                id={inputId}
                aria-describedby={`${inputId}-hint`}
                inputMode="numeric"
                placeholder="0,00"
                disabled={disabled}
                value={values[account.id] || ''}
                onChange={(event) => onChange(account.id, maskMoney(event.target.value))}
                className="h-10 border-none bg-transparent shadow-none focus-visible:ring-0"
              />
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);
