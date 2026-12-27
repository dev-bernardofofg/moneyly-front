import { BaseDialog } from '@/components/portals/base-dialog';
import { Badge } from '@/components/ui/badge';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IAccountTileProps } from '@/types/routes-accounts.type';
import { Clock, Landmark, PiggyBank } from 'lucide-react';
import { AccountActions } from './account-actions';
import {
  ASK_BALANCE_LABEL,
  CHECKING_TYPE_LABEL,
  DEFAULT_ACCOUNT_LABEL,
  EDIT_ACCOUNT_LABEL,
  LATE_SPOKEN,
  NO_BALANCE_SPOKEN,
  SAVINGS_TYPE_LABEL,
} from './accounts.constant';
import { accountBadge, accountBalance } from './accounts.helpers';

export const AccountTile = ({
  account,
  isOpen,
  disabled,
  isRemoving,
  onOpen,
  onRemove,
}: IAccountTileProps) => {
  const balance = accountBalance(account);
  const badge = accountBadge(account);
  let Icon = Landmark;
  let typeLabel = CHECKING_TYPE_LABEL;
  if (account.type === 'savings') {
    Icon = PiggyBank;
    typeLabel = SAVINGS_TYPE_LABEL;
  }
  let spokenBalance = NO_BALANCE_SPOKEN;
  if (balance !== null) spokenBalance = FN_UTILS_NUMBERS.formatCurrency(balance);
  // O ícone diz o tipo só para quem vê.
  const spoken = [account.name, typeLabel];
  if (account.isDefault) spoken.push(DEFAULT_ACCOUNT_LABEL);
  spoken.push(spokenBalance);
  if (badge) spoken.push(badge.text);
  if (badge?.late) spoken.push(LATE_SPOKEN);

  return (
    <li
      className={cn(
        'glass relative flex min-w-0 flex-col gap-1 rounded-2xl border px-2.5 py-2.5 md:px-3',
        // Apagado sem opacidade, que derrubaria o contraste do texto.
        disabled ? 'border-dashed text-muted-foreground' : 'hover:border-primary-strong/60',
        isOpen && 'outline-2 -outline-offset-2 outline-primary-strong outline-solid'
      )}
    >
      {/* Cobre o bloco: o que é clicável por cima dele fica em relative z-10, como irmão. */}
      <button
        type="button"
        aria-label={spoken.join(', ')}
        aria-pressed={isOpen}
        disabled={disabled}
        title={account.name}
        onClick={() => onOpen(account.id)}
        className="absolute inset-0 cursor-pointer rounded-2xl disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
      />
      <span aria-hidden className="flex min-w-0 items-center gap-2 pt-0.5">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate text-sm font-semibold">{account.name}</span>
      </span>
      {balance !== null ? (
        <span
          aria-hidden
          className={cn(
            'whitespace-nowrap text-lg font-bold tabular-nums md:text-xl',
            balance < 0 && 'text-expense-strong'
          )}
        >
          {spokenBalance}
        </span>
      ) : (
        <BaseDialog
          title={EDIT_ACCOUNT_LABEL}
          description={account.name}
          trigger={
            <button
              type="button"
              aria-label={`${ASK_BALANCE_LABEL}, ${account.name}`}
              className="relative z-10 -my-2 min-h-11 self-start text-sm font-medium text-primary-strong underline-offset-2 hover:underline"
            >
              {ASK_BALANCE_LABEL}
            </button>
          }
        >
          <UpsertAccountForm account={account} />
        </BaseDialog>
      )}
      <div className="mt-auto flex min-h-10 items-end justify-between gap-1">
        {/* No celular o bloco é estreito: os selos empilham ao lado do "⋯" e o da data quebra em duas
            linhas. A margem negativa mantém os dois dentro da altura do botão. */}
        <span
          aria-hidden
          className="-my-1 flex min-w-0 flex-col items-start gap-0.5 self-center tablet:my-0 tablet:flex-row tablet:flex-wrap tablet:gap-1"
        >
          {badge && (
            <Badge
              className={cn(
                'shrink rounded-[11px] border-transparent px-1.5 text-left leading-3 whitespace-normal tablet:px-2 tablet:leading-4',
                badge.late ? 'bg-warn text-warn-foreground' : 'bg-muted text-muted-foreground'
              )}
            >
              {badge.late && <Clock />}
              {badge.text}
            </Badge>
          )}
          {account.isDefault && (
            <Badge className="border-transparent bg-highlight px-2 py-0 text-primary-strong tablet:py-0.5">
              {DEFAULT_ACCOUNT_LABEL}
            </Badge>
          )}
        </span>
        <div className="-mr-2.5 ml-auto md:-mr-1.5">
          <AccountActions account={account} isRemoving={isRemoving} onRemove={onRemove} />
        </div>
      </div>
    </li>
  );
};
