'use client';

import { Button } from '@/components/ui/button';
import { RowActionsLayoutProvider } from '@/components/clickable/row-actions-layout';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { IRowActionsMenuProps } from '@/types/components-tables.type';

export const RowActionsMenu = ({
  children,
  title = 'Ações',
  triggerClassName,
}: IRowActionsMenuProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="rowAction"
        size="icon"
        className={triggerClassName}
        aria-label="Mais ações"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <MoreHorizontal className="size-[18px]" aria-hidden />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-10">
          <SheetHeader className="mb-2">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">
              Ações disponíveis para este item
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-1 [&>div]:flex-col [&>div]:items-stretch [&>div]:gap-1">
            <RowActionsLayoutProvider value="list">{children}</RowActionsLayoutProvider>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
