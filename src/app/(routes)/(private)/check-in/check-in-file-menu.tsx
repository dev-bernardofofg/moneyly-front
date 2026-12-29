'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ICheckInFileActionsProps } from '@/types/routes-check-in.type';
import { EllipsisVertical } from 'lucide-react';
import { Fragment, useId } from 'react';
import { BILL_ROWS_NOTE, MOVE_FILE_NOTE } from './check-in.constant';
import { fileMenuEntries } from './check-in-row-status.helpers';
import { useFocusHandOff } from '@/hooks/use-focus-hand-off';

export const CheckInFileMenu = ({
  files,
  busy,
  accountOptionsFor,
  onChooseAccount,
  onRemove,
  onFocusLost,
}: ICheckInFileActionsProps) => {
  const noteId = useId();
  const { choose, handleCloseFocus } = useFocusHandOff(onFocusLost);
  const entries = fileMenuEntries(files, accountOptionsFor);
  if (entries.length === 0) return null;

  const several = files.length > 1;
  let subject = files[0]!.source.name;
  if (several) subject = `${files.length} arquivos`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={busy}>
        <Button
          type="button"
          size="icon"
          variant="rowAction"
          className="-my-3 size-11 shrink-0 md:-my-1 md:size-7"
          aria-label={`Opções de ${subject}`}
        >
          <EllipsisVertical className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64" onCloseAutoFocus={handleCloseFocus}>
        {entries.map(({ file, moves, canRemove }, position) => {
          const moveNoteId = `${noteId}-move-${position}`;
          const billNoteId = `${noteId}-bill-${position}`;
          const isBill = file.preview!.bill !== null;
          return (
            <Fragment key={file.id}>
              {position > 0 && <DropdownMenuSeparator />}
              <DropdownMenuGroup
                aria-label={file.source.name}
                aria-describedby={isBill ? billNoteId : undefined}
              >
                {several && (
                  <DropdownMenuLabel className="truncate">{file.source.name}</DropdownMenuLabel>
                )}
                {moves.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    aria-describedby={moveNoteId}
                    className="max-md:min-h-11"
                    onSelect={() => choose(() => onChooseAccount(file, option.value))}
                  >
                    Mover para {option.label}
                  </DropdownMenuItem>
                ))}
                {moves.length > 0 && (
                  <p id={moveNoteId} className="px-2 py-1.5 text-xs text-muted-foreground">
                    {MOVE_FILE_NOTE}
                  </p>
                )}
                {isBill && (
                  <p id={billNoteId} className="px-2 py-1.5 text-xs text-muted-foreground">
                    {BILL_ROWS_NOTE}
                  </p>
                )}
                {canRemove && (
                  <DropdownMenuItem
                    className="text-expense-strong max-md:min-h-11"
                    onSelect={() => choose(() => onRemove(file.id))}
                  >
                    Remover arquivo
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
