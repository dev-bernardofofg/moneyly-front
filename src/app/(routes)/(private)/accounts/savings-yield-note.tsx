import {
  SAVINGS_YIELD_INVITE,
  SAVINGS_YIELD_NOTICE,
  SAVINGS_YIELD_SOURCE,
} from '@/components/cards/savings-yield.constant';
import { describeSavingsYield } from '@/components/cards/savings-yield.helpers';
import type { SavingsYieldNoteProps } from '@/types/routes-accounts.type';

export const SavingsYieldNote = ({ account }: SavingsYieldNoteProps) => {
  const description = describeSavingsYield(account);
  if (!description) {
    return <p className="mt-1 text-[13px] text-muted-foreground">{SAVINGS_YIELD_INVITE}</p>;
  }

  return (
    <div className="mt-1 space-y-1 text-[13px] text-muted-foreground">
      <p>{description}</p>
      <details>
        <summary className="cursor-pointer text-primary-strong">Como é estimado</summary>
        <p className="mt-1">{SAVINGS_YIELD_NOTICE}</p>
        <p className="mt-1 text-xs">{SAVINGS_YIELD_SOURCE}</p>
      </details>
    </div>
  );
};
