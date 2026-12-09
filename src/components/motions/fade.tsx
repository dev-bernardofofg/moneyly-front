'use client';

import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import type { FadeProps } from '@/types/components-motions.type';

export const Fade = ({
  children,
  duration = 0.3,
  delay = 0,
  direction,
  distance = 50,
  className,
}: FadeProps) => {
  const { open, isTablet } = useSidebar();

  const getDirectionalAnimation = () => {
    if (!direction) return {};

    const directionMap = {
      up: { y: distance },
      down: { y: -distance },
      left: { x: distance },
      right: { x: -distance },
    };

    return directionMap[direction];
  };

  return (
    <motion.main
      initial={{
        opacity: 0,
        ...getDirectionalAnimation(),
      }}
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
      }}
      exit={{
        opacity: 0,
        ...getDirectionalAnimation(),
      }}
      transition={{
        duration: duration,
        delay: delay,
        ease: 'easeOut',
      }}
      className={cn(
        'w-full h-screen bg-background base:w-auto tablet:max-w-[calc(100vw-var(--sidebar-width))] grid grid-rows-[auto_1fr]',
        !open && !isTablet && 'tablet:max-w-[100vw]',
        className
      )}
    >
      {children}
    </motion.main>
  );
};
