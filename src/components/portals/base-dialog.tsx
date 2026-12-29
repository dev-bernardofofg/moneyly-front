'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createContext, useContext, useRef, useState, type FocusEvent } from 'react';
import type {
  IBaseDialogProps,
  CloseGuard,
  IDialogGuardContextValue,
} from '@/types/components-portals.type';
import { DiscardDialog } from './discard-dialog';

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
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const isControlled = open !== undefined;
  const actualOpen = isControlled ? open : internalOpen;

  // Fechado por fora, com a pergunta aberta: sem isto ela voltaria na próxima abertura.
  if (!actualOpen && isAsking) setIsAsking(false);

  const changeOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && guardRef.current && !guardRef.current()) {
      setIsAsking(true);
      return;
    }
    changeOpen(next);
  };

  const discard = () => {
    setIsAsking(false);
    changeOpen(false);
  };

  // O onFocus do React também sobe do calendário e do select, que somem da tela ao fechar.
  const rememberFocus = ({ target, currentTarget }: FocusEvent<HTMLElement>) => {
    if (target !== currentTarget && currentTarget.contains(target)) lastFocusedRef.current = target;
  };

  // O Radix devolve o foco ao gatilho, e a pergunta não tem um: sem isto ele cai no body.
  const returnFocus = (event: Event) => {
    event.preventDefault();
    lastFocusedRef.current?.focus();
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
          onFocus={rememberFocus}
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
      <DiscardDialog
        open={isAsking}
        onKeepEditing={() => setIsAsking(false)}
        onDiscard={discard}
        onCloseAutoFocus={returnFocus}
      />
    </DialogGuardContext.Provider>
  );
};
