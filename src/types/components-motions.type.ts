import type React from 'react';
import type { ReactNode } from 'react';

export interface FadeProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  distance?: number;
  className?: string;
}

export interface StaggeredFadeProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  duration?: number;
  initialDelay?: number;
  variant?: 'default' | 'wrapper' | 'page' | 'slide-up' | 'slide-down' | 'scale';
  itemClassNames?: (string | undefined)[];
}

export interface ISwapFadePanelProps {
  className?: string;
  children: ReactNode;
}

export interface ISwapFadeProps extends ISwapFadePanelProps {
  // Muda junto com o conteúdo: é o que dispara a troca.
  swapKey: string;
}
