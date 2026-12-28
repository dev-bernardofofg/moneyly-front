import { savingsBalance } from '@/components/cards/savings-yield.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICheckInBankFieldsProps } from '@/types/routes-check-in.type';
import { CheckInMoneyInput } from './check-in-money-input';
import { OPEN_BILL_HINT, SAVINGS_HINT } from './check-in.constant';

const money = FN_UTILS_NUMBERS.formatCurrency;
const shortDay = (instant: string) => FN_UTILS_DATE.formatInBusinessTZ(instant, 'dd/MM');

export const CheckInBankFields = ({ openBills, savings, disabled }: ICheckInBankFieldsProps) => (
  <div className="@container border-t border-border pt-3">
    <h3 className="text-[13px] text-muted-foreground">Confira no app do banco, se quiser</h3>
    <div className="mt-2 grid gap-3 @md:grid-cols-2 @xl:grid-cols-3">
      {openBills.cards.map((card) => {
        const inputId = `open-bill-${card.accountId}`;
        let describedBy = `${inputId}-card ${inputId}-hint`;
        let informed = '';
        if (card.amount !== null && card.informedAt) {
          informed = `informado ${money(card.amount)} em ${shortDay(card.informedAt)}`;
          describedBy = `${inputId}-card ${inputId}-informed ${inputId}-hint`;
        }
        return (
          <div key={card.accountId} className="min-w-0 space-y-1 text-xs text-muted-foreground">
            <label htmlFor={inputId} className="block truncate text-[13px] text-foreground">
              Fatura aberta {card.name}
            </label>
            <CheckInMoneyInput
              id={inputId}
              describedBy={describedBy}
              disabled={disabled}
              value={openBills.values[card.accountId] || ''}
              onChange={(value) => openBills.onChange(card.accountId, value)}
            />
            <p id={`${inputId}-card`} className="tabular-nums">
              vence {shortDay(card.dueDate)}
            </p>
            {informed && (
              <p id={`${inputId}-informed`} className="tabular-nums">
                {informed}
              </p>
            )}
            <p id={`${inputId}-hint`}>{OPEN_BILL_HINT}</p>
          </div>
        );
      })}

      {savings.accounts.map((account) => {
        const inputId = `savings-balance-${account.id}`;
        const estimated = savingsBalance(account);
        let describedBy = `${inputId}-hint`;
        if (estimated !== null) describedBy = `${inputId}-estimated ${inputId}-hint`;
        return (
          <div key={account.id} className="min-w-0 space-y-1 text-xs text-muted-foreground">
            <label htmlFor={inputId} className="block truncate text-[13px] text-foreground">
              {account.name}, saldo bruto
            </label>
            <CheckInMoneyInput
              id={inputId}
              describedBy={describedBy}
              disabled={disabled}
              value={savings.values[account.id] || ''}
              onChange={(value) => savings.onChange(account.id, value)}
            />
            {estimated !== null && (
              <p id={`${inputId}-estimated`} className="tabular-nums">
                estimado {money(estimated)}
              </p>
            )}
            <p id={`${inputId}-hint`}>{SAVINGS_HINT}</p>
          </div>
        );
      })}
    </div>
  </div>
);
