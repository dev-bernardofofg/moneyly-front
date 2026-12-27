import type React from 'react';
import type { ReactNode } from 'react';

export interface IFadeProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  distance?: number;
  className?: string;
}

export interface IStaggeredFadeProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  duration?: number;
  initialDelay?: number;
  variant?: 'default' | 'wrapper' | 'page' | 'slide-up' | 'slide-down' | 'scale';
  itemClassNames?: (string | undefined)[];
}

export interface ISwapFadeProps {
  // Muda junto com o conteúdo: é o que dispara a troca.
  swapKey: string;
  className?: string;
  children: ReactNode;
}
