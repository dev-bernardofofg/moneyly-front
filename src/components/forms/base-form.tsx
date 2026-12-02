import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import type { BaseFormProps } from '@/types/components-forms.type';

export const BaseForm = ({ children, className, ...props }: BaseFormProps) => {
  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      {...props}
    >
      <StaggeredFade className={cn('space-y-4', className)} variant="default">
        {children}
      </StaggeredFade>
    </motion.form>
  );
};
