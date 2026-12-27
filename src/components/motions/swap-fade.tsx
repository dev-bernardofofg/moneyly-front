'use client';

import { cn } from '@/lib/utils';
import type { ISwapFadeProps } from '@/types/components-motions.type';
import { useEffect, useState } from 'react';
import { SWAP_FADE_CLASS, SWAP_FADE_LEAVE_MS, SWAP_FADE_LEAVING_CLASS } from './swap-fade.constant';

// Troca de conteúdo: o antigo sai antes de o novo entrar.
// Sem motion, que trava em trocas rápidas: o AnimatePresence mode="wait" prende o conteúdo do meio
// na tela, e o animate que vai e volta no mesmo quadro pode parar em opacidade 0.
export const SwapFade = (props: ISwapFadeProps) => {
  // null: o antigo já saiu e o lugar está livre.
  const [shown, setShown] = useState<ISwapFadeProps | null>(props);
  const isLeaving = shown !== null && shown.swapKey !== props.swapKey;

  // Quem entra é decidido aqui, com as props deste render: vale sempre a última chave pedida.
  if (!isLeaving && shown !== props) setShown(props);

  useEffect(() => {
    if (!isLeaving) return;

    const timer = setTimeout(() => setShown(null), SWAP_FADE_LEAVE_MS);
    return () => clearTimeout(timer);
  }, [isLeaving]);

  const { swapKey, className, children } = isLeaving ? shown : props;

  return (
    <div
      key={swapKey}
      // Saindo, ainda está na tela com os dados antigos: não pode receber clique nem foco.
      inert={isLeaving}
      className={cn(SWAP_FADE_CLASS, isLeaving && SWAP_FADE_LEAVING_CLASS, className)}
    >
      {children}
    </div>
  );
};
