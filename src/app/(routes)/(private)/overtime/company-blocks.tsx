import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { ICompanyBlocksProps } from '@/types/routes-overtime.type';
import { formatHoursLong } from './overtime-report.helpers';
import { companyLabel, formatHoursShort } from './overtime.helpers';
import { MINUTES_PER_HOUR, REMOVED_SUFFIX } from './overtime.constant';

export const CompanyBlocks = ({ slices, selectedId, onToggle }: ICompanyBlocksProps) => {
  if (slices.length < 2) return null;
  const hasRemoved = slices.some((slice) => slice.isRemoved);

  return (
    <div
      role="group"
      aria-label="Horas por empresa, toque para filtrar"
      data-company-blocks
      className="flex shrink-0 gap-[3px] overflow-x-auto"
    >
      {slices.map((slice) => {
        const name = companyLabel(slice.name, slice.isRemoved);
        const hours = formatHoursLong(slice.minutes / MINUTES_PER_HOUR);
        const isSelected = slice.companyId === selectedId;

        return (
          <button
            key={slice.companyId}
            type="button"
            title={name}
            aria-label={`${name}: ${hours}, ${FN_UTILS_NUMBERS.formatCurrency(slice.amount)}`}
            aria-pressed={isSelected}
            onClick={() => onToggle(slice.companyId)}
            // Proporcional às horas, mas sem sumir: abaixo do mínimo o grupo rola de lado.
            style={{ flex: `${slice.minutes} 1 0` }}
            className={cn(
              'h-12 min-w-[76px] cursor-pointer overflow-hidden rounded-[10px] border-2 px-2 text-left whitespace-nowrap',
              // O anel por dentro: a rolagem do grupo cortaria um anel por fora.
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-inset',
              // Com uma marca de terceira linha, todos alinham por cima: senão as horas desencontram.
              hasRemoved && 'flex flex-col',
              isSelected
                ? 'border-primary-strong bg-primary-strong/34 text-foreground'
                : 'border-transparent bg-muted first:bg-primary-strong/14'
            )}
          >
            <span className="block text-[15px] leading-tight font-semibold tabular-nums">
              {formatHoursShort(slice.minutes)}
            </span>
            <span
              className={cn(
                'block truncate text-[11px] leading-tight',
                !isSelected && 'text-muted-foreground'
              )}
            >
              {slice.name}
            </span>
            {slice.isRemoved && (
              <span className="block text-[10px] leading-none">{REMOVED_SUFFIX}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
