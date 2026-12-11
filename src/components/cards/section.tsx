'use client';

import { StaggeredFade } from '@/components/motions/staggered-fade';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { SectionProps } from '@/types/components-cards.type';

export const Section = ({
  title,
  children,
  className,
  classNameHeader,
  classNameContent,
  titleRef,
  action,
}: SectionProps) => {
  return (
    <StaggeredFade className="size-full">
      <Card className={classNameContent}>
        <CardHeader
          className={cn(
            'px-[22px] pb-0 pt-[22px]',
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

        <CardContent className={cn('px-[22px] pb-[22px] pt-4', className)}>{children}</CardContent>
      </Card>
    </StaggeredFade>
  );
};
