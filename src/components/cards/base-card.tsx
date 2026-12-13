import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { BaseCardProps } from '@/types/components-cards.type';

export const BaseCard = ({
  children,
  title,
  description,
  className,
  contentClassName,
  footer,
  headerAction,
}: BaseCardProps) => {
  return (
    <Card className={cn('grid grid-rows-[auto_1fr_auto] overflow-hidden', className)}>
      <CardHeader
        className={cn(
          'px-6 pb-0 pt-6',
          headerAction && 'flex-row items-baseline justify-between space-y-0'
        )}
      >
        <div className="flex flex-col space-y-2">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {headerAction}
      </CardHeader>

      <CardContent className={cn('overflow-y-auto px-6 pb-6 pt-4', contentClassName)}>
        {children}
      </CardContent>
      {footer && <CardFooter className="px-6 pb-6">{footer}</CardFooter>}
    </Card>
  );
};
