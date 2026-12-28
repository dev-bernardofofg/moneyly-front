'use client';

import type { IExceptionsCardProps } from '@/types/routes-check-in.type';
import { CheckInBankFields } from './check-in-bank-fields';
import { CheckInExceptionRow } from './check-in-exception-row';
import { isOpenException, listExceptions } from './check-in.helpers';

export const ExceptionsCard = ({
  files,
  disabled,
  bankFields,
  ...choices
}: IExceptionsCardProps) => {
  const exceptions = listExceptions(files);
  const open = exceptions.filter(({ item, row }) => isOpenException(item, row)).length;
  const hasBankFields =
    bankFields !== undefined &&
    bankFields.openBills.cards.length + bankFields.savings.accounts.length > 0;
  if (exceptions.length === 0 && !hasBankFields) return null;

  return (
    <section className="rounded-2xl border glass p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold">
          {exceptions.length > 0 ? 'Só isto precisa de você' : 'Nada para revisar'}
        </h2>
        <p className="shrink-0 text-[13px] text-muted-foreground">
          {open > 0 ? `${open} em aberto` : 'tudo certo'}
        </p>
      </div>

      {exceptions.length > 0 && (
        <ul aria-label="Exceções">
          {exceptions.map((exception) => (
            <CheckInExceptionRow
              key={`${exception.file.id}-${exception.item.externalId}`}
              exception={exception}
              disabled={disabled}
              {...choices}
            />
          ))}
        </ul>
      )}

      {hasBankFields && <CheckInBankFields {...bankFields} disabled={disabled} />}
    </section>
  );
};
