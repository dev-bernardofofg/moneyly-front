import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full bg-background rounded-[10px] border border-input px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground read-only:bg-muted read-only:text-muted-foreground read-only:focus-visible:ring-0 focus-visible:outline-hidden focus-visible:border-primary-strong focus-visible:ring-[3px] focus-visible:ring-primary-strong/30 disabled:cursor-not-allowed disabled:opacity-40 md:text-sm',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
