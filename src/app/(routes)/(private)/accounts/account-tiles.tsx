import type { IAccountTilesProps } from '@/types/routes-accounts.type';
import { AccountTile } from './account-tile';
import { ACCOUNT_LIST_LABEL } from './accounts.constant';

export const AccountTiles = ({ accounts, openId, ...tileProps }: IAccountTilesProps) => (
  <ul
    aria-label={ACCOUNT_LIST_LABEL}
    className="grid grid-cols-2 gap-2 tablet:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
  >
    {accounts.map((account) => (
      <AccountTile
        key={account.id}
        account={account}
        isOpen={account.id === openId}
        {...tileProps}
      />
    ))}
  </ul>
);
