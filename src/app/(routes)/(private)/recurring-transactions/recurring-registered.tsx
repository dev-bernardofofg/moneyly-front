'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import type { IRecurringRegisteredProps } from '@/types/routes-recurring-transactions.type';
import { RecurringSuggestions } from './recurring-suggestions';
import { keepsDialogOpen, suggestionsButtonLabel } from './recurring-suggestions.helpers';
import { SCREEN_WORDS, SUGGESTION_WORDS } from './recurring-transaction.constant';
import { RecurringTransactionTable } from './recurring-transaction.table';

export const RecurringRegistered = ({
  suggestions,
  focus,
  ...table
}: IRecurringRegisteredProps) => {
  // Desestruturado: lido como `focus.x`, o lint do Compiler trata o objeto inteiro como ref.
  const { setHeading, focusHeading, buttonRef, isDialogOpen, setDialogOpen, handleCloseFocus } =
    focus;
  const count = suggestions.suggestions.length;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-9">
        <h2
          ref={setHeading}
          tabIndex={-1}
          className="rounded-sm px-1 text-[15px] font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {SCREEN_WORDS.tableTitle}
        </h2>
        {count > 0 && (
          <Button
            ref={buttonRef}
            variant="outline"
            className="h-11 md:h-9"
            aria-haspopup="dialog"
            onClick={() => setDialogOpen(true)}
          >
            {suggestionsButtonLabel(count)}
          </Button>
        )}
      </div>
      <RecurringTransactionTable {...table} onRemoved={focusHeading} />
      {/* Fora da condição do botão: cadastrar tudo tira o botão, e o foco ainda precisa de destino. */}
      <BaseDialog
        title={SUGGESTION_WORDS.dialogTitle}
        description={SUGGESTION_WORDS.dialogDescription}
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        onCloseAutoFocus={handleCloseFocus}
        onEscapeKeyDown={keepsDialogOpen}
      >
        <RecurringSuggestions {...suggestions} isEmbedded />
      </BaseDialog>
    </div>
  );
};
