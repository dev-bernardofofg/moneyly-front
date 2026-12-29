'use client';

import { useGetAccounts } from '@/api/generated/hooks/accounts/accounts';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { Check, Clock, WalletCards } from 'lucide-react';
import { NO_DATA_LABEL } from '../accounts/accounts.constant';
import {
  ACCOUNTS_SHORTCUT_TITLE,
  ADD_ACCOUNT_LABEL,
  hiddenAccountsLabel,
  hiddenOnTimeLabel,
  LATE_ACCOUNT_SPOKEN,
  UNTIL_PREFIX,
} from './profile.constant';
import { accountShortcut, shortcutState, toShortcutQuery } from './profile.helpers';
import { ShortcutBlock } from './shortcut-block';
import { ShortcutTile } from './shortcut-tile';

export const AccountsShortcut = () => {
  const accounts = useGetAccounts();
  let list = accountShortcut([]);
  if (accounts.data) list = accountShortcut(accounts.data.data);
  let more = hiddenOnTimeLabel(list.hidden);
  if (list.hiddenLate) more = hiddenAccountsLabel(list.hidden);

  return (
    <ShortcutTile
      title={ACCOUNTS_SHORTCUT_TITLE}
      href={ROUTES.ACCOUNTS}
      Icon={WalletCards}
      state={shortcutState(toShortcutQuery(accounts))}
      onRetry={() => void accounts.refetch()}
    >
      {list.rows.length === 0 ? (
        <div className="flex min-h-0 flex-1">
          <ShortcutBlock tone="empty">{ADD_ACCOUNT_LABEL}</ShortcutBlock>
        </div>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-1 text-xs">
          {list.rows.map((row) => (
            <li
              key={row.id}
              className={cn(
                'flex min-h-0 flex-1 items-center justify-between gap-1 whitespace-nowrap rounded-lg border px-1.5 tablet:px-2 lg:max-xl:px-1.5',
                row.late ? 'border-dashed border-warn bg-warn/15' : 'border-transparent bg-muted'
              )}
            >
              <span className="min-w-0 truncate font-medium">{row.name}</span>
              <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                {row.late && (
                  <>
                    <Clock aria-hidden className="size-3" />
                    <span className="sr-only">{LATE_ACCOUNT_SPOKEN}, </span>
                  </>
                )}
                {!row.late && row.day && <Check aria-hidden className="size-3" />}
                {row.day ? (
                  <span>
                    <span className="max-tablet:sr-only lg:max-xl:sr-only">{UNTIL_PREFIX} </span>
                    {row.day}
                  </span>
                ) : (
                  <span>{NO_DATA_LABEL}</span>
                )}
              </span>
            </li>
          ))}
          {list.hidden > 0 && (
            <li className="flex min-h-0 flex-1 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              {more}
            </li>
          )}
        </ul>
      )}
    </ShortcutTile>
  );
};
