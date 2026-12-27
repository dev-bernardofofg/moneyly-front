import { Section } from '@/components/cards/section';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useElementSize } from '@/hooks/use-element-size';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { ICategoryRankingSectionProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';
import { CATEGORY_BLOCKS_ASPECT, CATEGORY_BLOCKS_TITLE } from './category-blocks.constant';
import { buildCategoryBlocks, describeSpent } from './category-blocks.helpers';
import { rankExpenses } from './category-ranking.helpers';

export const CategoryBlocksSection = ({
  series,
  stats,
  loading,
  error = false,
  onRetry,
}: ICategoryRankingSectionProps) => {
  const [boxRef, boxSize] = useElementSize<HTMLUListElement>();
  const ranking = rankExpenses(series);
  const blocks = buildCategoryBlocks(ranking, boxSize);
  const unlabelled = blocks.filter((block) => !block.labelled);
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
      ) : blocks.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Nenhum gasto neste período.</p>
      ) : (
        <>
          <ul
            ref={boxRef}
            className="relative w-full"
            style={{ aspectRatio: CATEGORY_BLOCKS_ASPECT }}
            aria-label={CATEGORY_BLOCKS_TITLE}
          >
            {blocks.map((block) => (
              <li
                key={block.key}
                className="absolute p-px"
                style={{
                  left: `${block.x}%`,
                  top: `${block.y}%`,
                  width: `${block.width}%`,
                  height: `${block.height}%`,
                }}
              >
                <div
                  role="img"
                  aria-label={block.label}
                  title={block.label}
                  className={cn(
                    'flex size-full flex-col justify-end overflow-hidden rounded-md',
                    block.labelled && 'px-2 py-1.5',
                    block.tone
                  )}
                >
                  {block.labelled && (
                    <>
                      <span className="truncate text-sm font-bold leading-tight tabular-nums">
                        {block.amount}
                      </span>
                      <span className="truncate text-xs leading-tight">{block.name}</span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {unlabelled.length > 0 && (
            // O rótulo de cada bloco já é lido: a lista é só para quem enxerga.
            <ul aria-hidden className="mt-3 space-y-1 text-sm">
              {unlabelled.map((block) => (
                // Na coluna estreita o valor desce, para o nome não virar uma letra.
                <li key={block.key} className="flex flex-wrap items-center justify-between gap-x-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={cn('size-2.5 shrink-0 rounded-sm', block.tone)} />
                    <span className="truncate">{block.name}</span>
                  </span>
                  <span className="ml-auto shrink-0 tabular-nums">{block.amount}</span>
                </li>
              ))}
            </ul>
          )}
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
