'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createContext, useContext, useRef, useState } from 'react';
import type {
  IBaseDialogProps,
  CloseGuard,
  IDialogGuardContextValue,
} from '@/types/components-portals.type';

/** true = pode fechar; false = bloquear (pedir confirmação). */
const DialogGuardContext = createContext<IDialogGuardContextValue | null>(null);

/** Form filho registra um guard de fechamento (ex.: bloquear se sujo). */
export const useDialogCloseGuard = () => useContext(DialogGuardContext);

export const BaseDialog = ({
  trigger,
  children,
  title,
  description,
  open,
  onOpenChange,
  onCloseAutoFocus,
  onEscapeKeyDown,
}: IBaseDialogProps) => {
  const guardRef = useRef<CloseGuard | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const actualOpen = isControlled ? open : internalOpen;

  const handleOpenChange = (next: boolean) => {
    if (
      !next &&
      guardRef.current &&
      !guardRef.current() &&
      !window.confirm('Descartar alterações não salvas?')
    ) {
      return;
    }
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <DialogGuardContext.Provider
      value={{
        setGuard: (guard) => {
          guardRef.current = guard;
        },
      }}
    >
      <Dialog open={actualOpen} onOpenChange={handleOpenChange}>
        {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
        <DialogContent
          className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-y-auto"
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={onEscapeKeyDown}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    </DialogGuardContext.Provider>
  );
};
