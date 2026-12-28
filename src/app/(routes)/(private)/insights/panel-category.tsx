'use client';

import { DeltaPill } from '@/components/cards/delta-pill';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { transactionsHref } from '@/lib/search-params';
import { cn } from '@/lib/utils';
import type { IPanelCategoryProps } from '@/types/routes-insights.type';
import { CategoryPlaces } from './category-places';
import {
  COLUMNS_LABEL,
  FACT_SEPARATOR,
  NOTHING_IN_PERIOD_MESSAGE,
  SELECTED_WORD,
  SHORT_NAME_LENGTH,
  seeEntriesLabel,
  UNPOSTED_INSTALLMENTS_LABEL,
} from './insights.constant';
import { PanelLink } from './panel-link';
import { PanelHeading } from './panel-heading';
import { categoryDetail } from './panel.helpers';

export const PanelCategory = ({
  insights,
  river,
  categoryId,
  onBack,
  onRetry,
  onOpenEntries,
}: IPanelCategoryProps) => {
  const detail = categoryDetail({ insights, river }, categoryId);
  const { name, color, amount, unposted, count, columns, pill, note, facts } = detail;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeading title={name} color={color} onBack={onBack} />
      <div className="flex flex-col items-start gap-1">
        <p className="text-2xl font-bold tabular-nums">{FN_UTILS_NUMBERS.formatCurrency(amount)}</p>
        {pill && <DeltaPill pill={pill} />}
        {note && <p className="text-muted-foreground text-xs">{note}</p>}
        {facts.length > 0 && (
          <p className="text-muted-foreground text-xs tabular-nums">{facts.join(FACT_SEPARATOR)}</p>
        )}
      </div>
      <ul aria-label={COLUMNS_LABEL} className="flex items-end gap-1.5">
        {columns.map((column) => (
          <li
            key={column.periodId}
            className="@container flex min-w-0 flex-1 flex-col items-center gap-1"
          >
            <span className="sr-only">
              {`${column.name}, ${FN_UTILS_NUMBERS.formatCurrency(column.amount)}`}
              {column.selected && `, ${SELECTED_WORD}`}
            </span>
            <span
              aria-hidden
              className="text-muted-foreground hidden text-[10px] leading-none whitespace-nowrap tabular-nums @[44px]:inline"
            >
              {column.text}
            </span>
            <span
              aria-hidden
              className="text-muted-foreground text-[10px] leading-none whitespace-nowrap tabular-nums @[44px]:hidden"
            >
              {column.roundedText}
            </span>
            <span
              aria-hidden
              className={cn('w-full rounded-t-sm', !column.selected && 'opacity-40')}
              style={{ height: column.height, backgroundColor: color }}
            />
            <span
              aria-hidden
              className={cn(
                'text-[11px] leading-none',
                column.selected ? 'font-semibold' : 'text-muted-foreground'
              )}
            >
              {column.name.slice(0, SHORT_NAME_LENGTH)}
            </span>
          </li>
        ))}
      </ul>
      {amount === 0 && <p className="text-muted-foreground text-sm">{NOTHING_IN_PERIOD_MESSAGE}</p>}
      {amount > 0 && (
        <CategoryPlaces periodId={insights.period.id} categoryId={categoryId} onRetry={onRetry} />
      )}
      {unposted > 0 && (
        <p className="flex items-center justify-between gap-3 border-t pt-2 text-sm">
          <span className="text-muted-foreground min-w-0">{UNPOSTED_INSTALLMENTS_LABEL}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {FN_UTILS_NUMBERS.formatCurrency(unposted)}
          </span>
        </p>
      )}
      {count > 0 && onOpenEntries && (
        <PanelLink
          href={transactionsHref({ type: 'expense', category: categoryId })}
          onClick={onOpenEntries}
        >
          {seeEntriesLabel(count)}
        </PanelLink>
      )}
    </div>
  );
};
