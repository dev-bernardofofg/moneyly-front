'use client';

import { StaggeredFade } from '@/components/motions/staggered-fade';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ISectionProps } from '@/types/components-cards.type';

export const Section = ({
  title,
  children,
  className,
  classNameHeader,
  classNameContent,
  titleRef,
  action,
}: ISectionProps) => {
  return (
    <StaggeredFade className="size-full">
      <Card className={classNameContent}>
        <CardHeader
          className={cn(
            'px-5 pb-0 pt-5',
            action && 'flex-row items-center justify-between space-y-0',
            classNameHeader
          )}
        >
          <CardTitle
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className="flex items-center gap-2 outline-hidden"
          >
            <span className="text-[17px] font-semibold">{title}</span>
          </CardTitle>
          {action}
        </CardHeader>

        <CardContent className={cn('px-5 pb-5 pt-3', className)}>{children}</CardContent>
      </Card>
    </StaggeredFade>
  );
};
