'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IPanelOthersProps } from '@/types/routes-insights.type';
import { NOTHING_IN_PERIOD_MESSAGE, OTHERS_COLOR, OTHERS_NAME } from './insights.constant';
import { PanelHeading } from './panel-heading';
import { othersRows } from './panel.helpers';

export const PanelOthers = ({ insights, river, onSelect, onBack }: IPanelOthersProps) => {
  const rows = othersRows(insights, river);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="flex flex-col gap-3">
      <PanelHeading title={OTHERS_NAME} color={OTHERS_COLOR} onBack={onBack} />
      <p className="text-2xl font-bold tabular-nums">{FN_UTILS_NUMBERS.formatCurrency(total)}</p>
      {rows.length === 0 && (
        <p className="text-muted-foreground text-sm">{NOTHING_IN_PERIOD_MESSAGE}</p>
      )}
      {rows.length > 0 && (
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.categoryId}>
              <button
                type="button"
                onClick={() => onSelect(row.categoryId)}
                className="hover:bg-muted focus-visible:outline-ring flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-left text-sm focus-visible:outline-2 md:min-h-9"
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: row.color }}
                />
                <span className="min-w-0 flex-1 truncate">{row.name}</span>{' '}
                <span className="shrink-0 font-semibold tabular-nums">
                  {FN_UTILS_NUMBERS.formatCurrency(row.amount)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
