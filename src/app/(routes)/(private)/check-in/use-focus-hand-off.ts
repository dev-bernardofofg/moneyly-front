import type { IFocusHandOff } from '@/types/routes-check-in.type';
import { useRef } from 'react';

// Aberto, o Radix puxa o foco de volta; ao fechar, devolve a quem abriu, que pode já ter saído da
// tela. Só depois de uma escolha a tela decide para onde o foco vai.
export const useFocusHandOff = (onFocusLost: () => void): IFocusHandOff => {
  const hasChosen = useRef(false);

  const choose = (action: () => void) => {
    hasChosen.current = true;
    action();
  };

  const handleCloseFocus = (event: Event) => {
    if (!hasChosen.current) return;
    hasChosen.current = false;
    event.preventDefault();
    onFocusLost();
  };

  return { choose, handleCloseFocus };
};
