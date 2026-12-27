import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { RowActionsMenu } from '@/components/tables/row-actions-menu';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import type { IAccountActionsProps } from '@/types/routes-accounts.type';
import { PencilIcon, Trash2 } from 'lucide-react';
import {
  EDIT_ACCOUNT_LABEL,
  EDIT_LABEL,
  REMOVE_ACCOUNT_DESCRIPTION,
  REMOVE_ACCOUNT_TITLE,
  REMOVE_LABEL,
} from './accounts.constant';

export const AccountActions = ({ account, isRemoving, onRemove }: IAccountActionsProps) => {
  const actions = (
    <>
      <BaseDialog
        title={EDIT_ACCOUNT_LABEL}
        description={account.name}
        trigger={
          <RowActionButton
            icon={PencilIcon}
            label={EDIT_LABEL}
            accessibleName={`${EDIT_LABEL} ${account.name}`}
          />
        }
      >
        <UpsertAccountForm account={account} />
      </BaseDialog>
      {!account.isDefault && (
        <ConfirmActionForm
          isLoading={isRemoving}
          onConfirm={() => onRemove(account.id)}
          title={REMOVE_ACCOUNT_TITLE}
          description={REMOVE_ACCOUNT_DESCRIPTION}
          trigger={
            <RowActionButton
              icon={Trash2}
              label={REMOVE_LABEL}
              destructive
              accessibleName={`${REMOVE_LABEL} ${account.name}`}
            />
          }
        />
      )}
    </>
  );

  return (
    // relative z-10: fica acima do botão (ou link) que cobre o bloco.
    <div className="relative z-10 shrink-0">
      <div className="hidden md:flex">{actions}</div>
      <div className="md:hidden">
        <RowActionsMenu title={account.name} triggerClassName="size-11">
          {actions}
        </RowActionsMenu>
      </div>
    </div>
  );
};
