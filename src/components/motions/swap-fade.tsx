'use client';

import type { ISwapFadeProps } from '@/types/components-motions.type';
import { useEffect, useState } from 'react';
import { SwapFadePanel } from './swap-fade-panel';
import { SWAP_FADE_LEAVE_MS } from './swap-fade.constant';

// Troca de conteúdo: o antigo sai antes de o novo entrar.
// Sem AnimatePresence mode="wait": se a chave muda no instante em que a saída termina, ele monta
// o conteúdo do meio já "saindo", perde o aviso de fim e trava com ele na tela.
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
    <SwapFadePanel key={swapKey} isLeaving={isLeaving} className={className}>
      {children}
    </SwapFadePanel>
  );
};
