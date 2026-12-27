import { BaseDialog } from '@/components/portals/base-dialog';
import {
  SAVINGS_YIELD_INVITE,
  SAVINGS_YIELD_NOTE,
} from '@/components/cards/savings-yield.constant';
import { savingsYieldAmount, savingsYieldCaption } from '@/components/cards/savings-yield.helpers';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import type { ISavingsYieldNoteProps } from '@/types/routes-accounts.type';

export const SavingsYieldNote = ({ account }: ISavingsYieldNoteProps) => {
  const caption = savingsYieldCaption(account);
  // Com percentual e sem saldo informado não há o que estimar, e o convite já foi atendido.
  if (!caption && account.cdiPercent != null) return null;
  if (!caption) {
    return (
      <BaseDialog
        title="Editar conta"
        description={account.name}
        trigger={
          <button
            type="button"
            className="-my-3 min-h-11 cursor-pointer self-start text-[13px] font-medium text-primary-strong underline-offset-2 hover:underline md:my-0 md:min-h-0"
          >
            {SAVINGS_YIELD_INVITE}
          </button>
        }
      >
        <UpsertAccountForm account={account} />
      </BaseDialog>
    );
  }

  const amount = savingsYieldAmount(account);
  return (
    <div className="space-y-1 text-[13px]">
      <p className="text-muted-foreground">
        {amount && <span className="font-medium text-income-strong tabular-nums">{amount} </span>}
        {caption}
      </p>
      <p className="text-xs text-muted-foreground">{SAVINGS_YIELD_NOTE}</p>
    </div>
  );
};
