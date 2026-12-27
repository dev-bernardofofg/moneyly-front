'use client';

import type { ISwapFadeProps } from '@/types/components-motions.type';
import { AnimatePresence } from 'motion/react';
import { SwapFadePanel } from './swap-fade-panel';

// Troca de conteúdo: o antigo sai antes de o novo entrar.
export const SwapFade = ({ swapKey, className, children }: ISwapFadeProps) => (
  <AnimatePresence mode="wait">
    <SwapFadePanel key={swapKey} className={className}>
      {children}
    </SwapFadePanel>
  </AnimatePresence>
);
