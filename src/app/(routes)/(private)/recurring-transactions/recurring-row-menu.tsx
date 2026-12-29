'use client';

import { useDeleteRecurringTransactionsId } from '@/api/generated/hooks/recurring-transactions/recurring-transactions';
import { recurringDataQueryKeys } from '@/api/recurring-data-query-keys';
import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { queryClient } from '@/contexts';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertTransactionRecurringForm } from '@/forms/upsert-transaction-recurring.form';
import { useFocusHandOff } from '@/hooks/use-focus-hand-off';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import { CustomAxiosError } from '@/types/error.type';
import type {
  IRecurringRowDialog,
  IRecurringRowMenuProps,
} from '@/types/routes-recurring-transactions.type';
import { EllipsisVertical } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { isCompletedInstallment } from './recurring-transaction.utils';

export const RecurringRowMenu = ({ item, onRemoved }: IRecurringRowMenuProps) => {
  const [dialog, setDialog] = useState<IRecurringRowDialog>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hasConfirmed = useRef(false);
  // Escolhido um item, o foco fica com o diálogo: o menu não o puxa de volta.
  const { choose, handleCloseFocus } = useFocusHandOff(() => {});

  const { mutate: remove } = useDeleteRecurringTransactionsId({
    mutation: {
      onSuccess: () => {
        toast.success('Transação recorrente removida');
        recurringDataQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      },
      onError: (error: CustomAxiosError) => {
        triggerRef.current?.focus();
        toastError(getErrorMessage(error));
      },
    },
  });

  const handleOpenChange = (open: boolean) => {
    if (!open) setDialog(null);
  };

  const returnFocus = (event: Event) => {
    event.preventDefault();
    // Confirmada a remoção, a linha vai sair: o foco no ⋮ dela iria junto.
    if (hasConfirmed.current && onRemoved) onRemoved();
    else triggerRef.current?.focus();
    hasConfirmed.current = false;
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            size="icon"
            variant="rowAction"
            className="size-11 shrink-0 md:size-8"
            aria-label={`Ações de ${item.title}`}
          >
            <EllipsisVertical className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={handleCloseFocus}>
          {!isCompletedInstallment(item) && (
            <DropdownMenuItem
              className="max-md:min-h-11"
              onSelect={() => choose(() => setDialog('edit'))}
            >
              Editar
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-expense-strong max-md:min-h-11"
            onSelect={() => choose(() => setDialog('remove'))}
          >
            Remover
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <BaseDialog
        title="Editar recorrente"
        description="Editar transação recorrente"
        open={dialog === 'edit'}
        onOpenChange={handleOpenChange}
        onCloseAutoFocus={returnFocus}
      >
        <UpsertTransactionRecurringForm recurringTransaction={item} />
      </BaseDialog>
      <ConfirmActionForm
        title="Remover recorrente"
        description="Tem certeza que deseja remover esta transação recorrente?"
        open={dialog === 'remove'}
        onOpenChange={handleOpenChange}
        onCloseAutoFocus={returnFocus}
        onConfirm={() => {
          hasConfirmed.current = true;
          remove({ id: item.id });
        }}
      />
    </>
  );
};
