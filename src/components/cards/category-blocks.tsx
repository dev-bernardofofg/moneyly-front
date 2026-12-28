import { useElementSize } from '@/hooks/use-element-size';
import { cn } from '@/lib/utils';
import type { ICategoryBlocksProps } from '@/types/components-cards.type';
import { CATEGORY_BLOCKS_ASPECT } from './category-blocks.constant';
import { buildCategoryBlocks } from './category-blocks.helpers';

export const CategoryBlocks = ({ ranking, label }: ICategoryBlocksProps) => {
  const [boxRef, boxSize] = useElementSize<HTMLUListElement>();
  const blocks = buildCategoryBlocks(ranking, boxSize);
  const unlabelled = blocks.filter((block) => !block.labelled);

  return (
    <>
      <ul
        ref={boxRef}
        className="relative w-full"
        style={{ aspectRatio: CATEGORY_BLOCKS_ASPECT }}
        aria-label={label}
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
    </>
  );
};
