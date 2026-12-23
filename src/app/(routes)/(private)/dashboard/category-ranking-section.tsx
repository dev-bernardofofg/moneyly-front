import { Section } from '@/components/cards/section';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { CategoryRankingSectionProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';
import { CATEGORY_RANKING_TITLE } from './category-ranking.constant';
import { rankExpenses } from './category-ranking.helpers';

export const CategoryRankingSection = ({
  series,
  loading,
  error = false,
  onRetry,
}: CategoryRankingSectionProps) => {
  const ranking = rankExpenses(series);

  return (
    <Section
      title={CATEGORY_RANKING_TITLE}
      action={
        <Link
          href={ROUTES.INSIGHTS}
          className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Ver gastos
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3" aria-label="Carregando gastos por categoria">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : error ? (
        <BlockError message="Não foi possível carregar os gastos." onRetry={onRetry} />
      ) : ranking.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Nenhum gasto neste período.</p>
      ) : (
        <ul className="space-y-3" aria-label={CATEGORY_RANKING_TITLE}>
          {ranking.map((category, index) => (
            <li key={category.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-[15px]">
                <span className="min-w-0 truncate">{category.name}</span>
                <span className="shrink-0 font-medium tabular-nums">
                  {FN_UTILS_NUMBERS.formatCurrency(category.amount)}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-sm bg-muted" aria-hidden>
                <div
                  className={cn(
                    'h-full rounded-sm',
                    index === 0 ? 'bg-primary-strong' : 'bg-muted-foreground/60'
                  )}
                  style={{ width: `${category.widthPct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
};
