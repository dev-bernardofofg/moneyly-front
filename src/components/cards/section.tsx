'use client';

import { StaggeredFade } from '@/components/motions/staggered-fade';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { SectionProps } from '@/types/components-cards.type';

export const Section = ({
  Icon,
  title,
  children,
  className,
  classNameHeader,
  classNameContent,
  titleRef,
}: SectionProps) => {
  return (
    <StaggeredFade className="size-full">
      <Card className={classNameContent}>
        <CardHeader className={cn('border-b border-border', classNameHeader)}>
          <CardTitle
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className="flex items-center gap-2 outline-hidden"
          >
            <Icon className="size-5 text-primary-strong" />
            <span className="text-[17px] font-semibold">{title}</span>
          </CardTitle>
        </CardHeader>

        <CardContent className={cn('pt-4', className)}>{children}</CardContent>
      </Card>
    </StaggeredFade>
  );
};
