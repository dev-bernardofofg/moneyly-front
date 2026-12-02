import type React from 'react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface FadeProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  distance?: number;
  className?: string;
}

export interface FloatingElementsProps {
  className?: string;
  Icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg';
  animation?: 'float' | 'pulse' | 'bounce' | 'spin';
  opacity?: 'subtle' | 'medium' | 'strong';
  delay?: number;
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
