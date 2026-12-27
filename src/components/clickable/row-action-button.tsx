'use client';

import { Button } from '@/components/ui/button';
import { useRowActionsLayout } from '@/components/clickable/row-actions-layout';
import { cn } from '@/lib/utils';
import { forwardRef } from 'react';
import type { IRowActionButtonProps } from '@/types/components-clickable.type';

export const RowActionButton = forwardRef<HTMLButtonElement, IRowActionButtonProps>(
  ({ icon: Icon, label, destructive = false, accessibleName, className, ...props }, ref) => {
    const layout = useRowActionsLayout();
    const variant = destructive ? 'rowActionDestructive' : 'rowAction';

    if (layout === 'list') {
      return (
        <Button
          ref={ref}
          variant={variant}
          className={cn(
            'h-12 w-full justify-start gap-3 px-3 text-[15px]',
            destructive ? 'text-expense-strong' : 'text-foreground',
            className
          )}
          {...props}
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </Button>
      );
    }

    return (
      <Button
        ref={ref}
        variant={variant}
        size="icon"
        aria-label={accessibleName || label}
        className={className}
        {...props}
      >
        <Icon className="size-[18px]" aria-hidden />
      </Button>
    );
  }
);
RowActionButton.displayName = 'RowActionButton';
