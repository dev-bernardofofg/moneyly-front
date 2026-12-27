'use client';

import type { ISwapFadePanelProps } from '@/types/components-motions.type';
import { motion, useIsPresent } from 'motion/react';

export const SwapFadePanel = ({ className, children }: ISwapFadePanelProps) => {
  const isPresent = useIsPresent();

  return (
    <motion.div
      // Saindo, ainda está na tela com os dados antigos: não pode receber clique nem foco.
      inert={!isPresent}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, transition: { duration: 0.12, ease: 'easeIn' } }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
