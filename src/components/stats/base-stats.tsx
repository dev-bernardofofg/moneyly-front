import { FN_UTILS_NUMBERS } from '@/lib/number';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { cva } from 'class-variance-authority';
import { AnimatePresence, motion } from 'framer-motion';
import type { BaseStatsProps } from '@/types/components-stats.type';

const variantsStats = cva(
  'rounded-2xl bg-card border border-border h-full transition-colors duration-300',
  {
    variants: {
      variant: {
        default: 'text-card-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
        destructive: 'text-card-foreground',
        neutral: 'text-card-foreground',
      },
    },
  }
);

const variantsText = cva('text-[28px] font-semibold tabular-nums leading-tight', {
  variants: {
    variant: {
      default: 'text-income-strong',
      secondary: 'text-info',
      destructive: 'text-expense-strong',
      neutral: 'text-foreground',
    },
  },
});

const variantsIconWrap = cva('flex size-9 shrink-0 items-center justify-center rounded-lg', {
  variants: {
    variant: {
      default: 'bg-income/10 text-income-strong',
      secondary: 'bg-info/10 text-info',
      destructive: 'bg-expense/10 text-expense-strong',
      neutral: 'bg-muted text-muted-foreground',
    },
  },
});

export const BaseStats = ({
  name,
  value,
  Icon,
  description,
  isMonetary = false,
  variant = 'default',
  loading = false,
  children,
  onClick,
  clickable = false,
}: BaseStatsProps) => {
  const clickableClasses = clickable
    ? 'cursor-pointer hover:border-primary-strong/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
    : '';

  return (
    <div
      className={cn(variantsStats({ variant }), clickableClasses)}
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-0">
        <CardTitle className="text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
          {name}
        </CardTitle>
        <span className={variantsIconWrap({ variant })}>
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="p-3 pt-2">
        <div className={cn(variantsText({ variant }), 'flex min-h-8 items-center')}>
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="skeleton"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              >
                <Skeleton className="h-7 w-20" />
              </motion.div>
            ) : (
              <motion.span
                key="value"
                initial={{ opacity: 0, y: 5, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -5, scale: 0.98 }}
                className={cn('min-w-0 truncate', !isMonetary && 'capitalize')}
                transition={{
                  duration: 0.25,
                  ease: 'easeOut',
                }}
              >
                {isMonetary ? FN_UTILS_NUMBERS.formatCurrency(Number(value)) : value}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {description && (
          <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
      {children}
    </div>
  );
};
