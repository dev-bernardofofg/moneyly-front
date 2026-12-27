'use client';

import type { ISwapFadePanelProps } from '@/types/components-motions.type';
import { motion } from 'motion/react';
import { SWAP_FADE_ENTER, SWAP_FADE_INITIAL, SWAP_FADE_LEAVE } from './swap-fade.constant';

export const SwapFadePanel = ({ isLeaving, className, children }: ISwapFadePanelProps) => (
  <motion.div
    // Saindo, ainda está na tela com os dados antigos: não pode receber clique nem foco.
    inert={isLeaving}
    initial={SWAP_FADE_INITIAL}
    animate={isLeaving ? SWAP_FADE_LEAVE : SWAP_FADE_ENTER}
    className={className}
  >
    {children}
  </motion.div>
);
