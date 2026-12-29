import { categoryStyle } from '@/lib/category-style';
import type { ICategoryBarsProps } from '@/types/routes-categories.type';
import { BAR_SOFT_PCT } from './category.constant';
import { categoryBars } from './category.helpers';

export const CategoryBars = ({ tile }: ICategoryBarsProps) => {
  const { color } = categoryStyle(tile.name);
  const { heights, averageLine } = categoryBars(tile);
  const soft = `color-mix(in srgb, ${color} ${BAR_SOFT_PCT}%, transparent)`;

  return (
    <div aria-hidden className="relative min-h-3 flex-1 border-b border-border">
      <div className="absolute inset-0 flex items-end gap-1">
        {tile.columns.map((column, position) => {
          let height = `${heights[position]}%`;
          // Coluna que não carregou fica vazia: um toco pareceria zero.
          if (column.amount === null) height = '0';
          let fill = soft;
          if (column.isSelected) fill = color;
          return (
            <span
              key={column.periodId}
              className="flex-1 rounded-t-[3px] transition-[height] duration-300 motion-reduce:transition-none"
              style={{ height, backgroundColor: fill }}
            />
          );
        })}
      </div>
      {averageLine !== null && (
        <span
          className="absolute inset-x-0 border-t border-dashed border-foreground/50"
          style={{ bottom: `${averageLine}%` }}
        />
      )}
    </div>
  );
};
