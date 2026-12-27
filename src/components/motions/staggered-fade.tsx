import { motion } from 'motion/react';
import { Children, isValidElement } from 'react';

import { cn } from '@/lib/utils';
import type { IStaggeredFadeProps } from '@/types/components-motions.type';

const variants = {
  default: {
    containerClass: '',
    initial: { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
  wrapper: {
    containerClass: 'overflow-hidden',
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
  page: {
    containerClass:
      'overflow-y-auto min-h-0 p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4 gap-3 grid grid-cols-[minmax(0,1fr)] grid-rows-[1fr]',
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
  'slide-up': {
    containerClass: 'overflow-hidden',
    initial: { opacity: 0, y: 50 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
  'slide-down': {
    containerClass: 'overflow-hidden',
    initial: { opacity: 0, y: -50 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
  scale: {
    containerClass: '',
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
};

export const StaggeredFade = ({
  children,
  className = '',
  staggerDelay = 0.06,
  duration,
  initialDelay = 0.1,
  variant = 'default',
  itemClassNames,
}: IStaggeredFadeProps) => {
  const selectedVariant = variants[variant];
  const finalDuration = duration || selectedVariant.transition.duration;
  const containerClassName = `${className} ${selectedVariant.containerClass}`.trim();
  const childArray = Children.toArray(children);

  if (childArray.length === 0) {
    return null;
  }

  return (
    <div className={containerClassName}>
      {childArray.map((child, index) => (
        <motion.div
          key={isValidElement(child) && child.key != null ? child.key : index}
          initial={selectedVariant.initial}
          animate={selectedVariant.animate}
          transition={{
            ...selectedVariant.transition,
            duration: finalDuration,
            delay: initialDelay + index * staggerDelay,
          }}
          // min-w-0: sem ele, um texto longo (nowrap/truncate) alarga a coluna do grid e a página rola de lado no celular.
          // empty:hidden: filho que renderiza null deixa o wrapper vazio, mas ele ainda é item do grid e ganha gap.
          className={cn('size-full min-w-0 empty:hidden', itemClassNames?.[index])}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
};
