'use client';

import { Loader2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { IBaseButtonProps } from '@/types/components-clickable.type';

export const BaseButton = ({
  children,
  isLoading,
  loadingText,
  className,
  disabled,
  clickAction = 'default',
  ...props
}: IBaseButtonProps) => {
  return (
    <Button
      className={cn('hover:cursor-pointer', className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" />
          {loadingText || children}
        </>
      ) : (
        <>
          {clickAction === 'create' && <Plus className="mr-1 size-4 " />}

          {children}
        </>
      )}
    </Button>
  );
};
