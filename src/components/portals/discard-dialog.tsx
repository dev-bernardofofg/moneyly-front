'use client';

import { BaseButton } from '@/components/clickable/base-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { IDiscardDialogProps } from '@/types/components-portals.type';

export const DiscardDialog = ({
  open,
  onKeepEditing,
  onDiscard,
  onCloseAutoFocus,
}: IDiscardDialogProps) => (
  <Dialog open={open} onOpenChange={onKeepEditing}>
    <DialogContent
      role="alertdialog"
      className="w-[calc(100%-1.5rem)]"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <DialogHeader>
        <DialogTitle>Descartar alterações?</DialogTitle>
        <DialogDescription>O que você preencheu ainda não foi salvo.</DialogDescription>
      </DialogHeader>
      <div className="flex items-center gap-2">
        <BaseButton variant="outline" className="w-full" onClick={onKeepEditing}>
          Continuar editando
        </BaseButton>
        <BaseButton variant="destructive" className="w-full" onClick={onDiscard}>
          Descartar
        </BaseButton>
      </div>
    </DialogContent>
  </Dialog>
);
