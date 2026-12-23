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
        highlight: 'border-transparent bg-highlight text-card-foreground',
      },
    },
  }
);

const variantsText = cva(
  'text-lg sm:text-[22px] md:text-[28px] font-semibold tabular-nums leading-tight',
  {
    variants: {
      variant: {
        default: 'text-income-strong',
        secondary: 'text-info',
        destructive: 'text-expense-strong',
        neutral: 'text-foreground',
        highlight: 'text-foreground',
      },
    },
  }
);

export const BaseStats = ({
  name,
  value,
  description,
  isMonetary = false,
  variant = 'default',
  loading = false,
  unavailable = false,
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
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0 pt-4 sm:px-5 sm:pt-5">
        <CardTitle className="text-[13px] font-medium text-muted-foreground">{name}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-2 sm:px-5 sm:pb-5">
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
                {unavailable ? (
                  <>
                    <span aria-hidden>—</span>
                    <span className="sr-only">indisponível</span>
                  </>
                ) : isMonetary ? (
                  FN_UTILS_NUMBERS.formatCurrency(Number(value))
                ) : (
                  value
                )}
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
