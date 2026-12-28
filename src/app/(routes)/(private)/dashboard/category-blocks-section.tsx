import { CategoryBlocks } from '@/components/cards/category-blocks';
import {
  CATEGORY_BLOCKS_ASPECT,
  CATEGORY_BLOCKS_TITLE,
} from '@/components/cards/category-blocks.constant';
import { describeSpent } from '@/components/cards/category-blocks.helpers';
import { rankExpenses } from '@/components/cards/category-ranking.helpers';
import { Section } from '@/components/cards/section';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/routes';
import type { ICategoryRankingSectionProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';

export const CategoryBlocksSection = ({
  series,
  stats,
  loading,
  error = false,
  onRetry,
}: ICategoryRankingSectionProps) => {
  const ranking = rankExpenses(series);
  const showTotal = !loading && !error && ranking.length > 0;
  const spent = describeSpent(ranking, stats);

  return (
    <Section
      title={CATEGORY_BLOCKS_TITLE}
      classNameHeader="flex-wrap gap-x-3 gap-y-1"
      action={
        <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3">
          {showTotal && (
            <span className="text-sm tabular-nums text-muted-foreground">{spent.total}</span>
          )}
          <Link
            href={ROUTES.INSIGHTS}
            className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Ver gastos
          </Link>
        </div>
      }
    >
      {loading ? (
        <div aria-label="Carregando gastos por categoria">
          <Skeleton className="w-full" style={{ aspectRatio: CATEGORY_BLOCKS_ASPECT }} />
        </div>
      ) : error ? (
        <BlockError message="Não foi possível carregar os gastos." onRetry={onRetry} />
      ) : ranking.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Nenhum gasto neste período.</p>
      ) : (
        <>
          <CategoryBlocks ranking={ranking} label={CATEGORY_BLOCKS_TITLE} />
          {spent.refund && (
            <p className="mt-3 text-sm tabular-nums text-muted-foreground">
              − {spent.refund} em estornos
            </p>
          )}
        </>
      )}
    </Section>
  );
};
