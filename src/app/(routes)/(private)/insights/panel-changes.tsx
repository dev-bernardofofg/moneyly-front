'use client';

import { DeltaPill } from '@/components/cards/delta-pill';
import { DELTA_ARROWS } from '@/components/cards/delta-pill.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import type { IPanelSummaryProps } from '@/types/routes-insights.type';
import Link from 'next/link';
import {
  CHANGE_KIND,
  CHANGES_TITLE,
  CHECK_IN_LABEL,
  DESTINATION_TITLE,
  NO_SPENDING_MESSAGE,
  REFUNDS_SUFFIX,
} from './insights.constant';
import { PanelRowDelta } from './panel-row-delta';
import { categoryChanges, chosenItem, refundOf, selectionId, totalChange } from './panel.helpers';

export const PanelChanges = ({ insights, river, onSelect }: IPanelSummaryProps) => {
  const { kind, delta, pill, note } = totalChange(insights);
  const rows = categoryChanges(insights, river);
  const refund = refundOf(insights);
  const chosen = chosenItem(insights);
  const isLate = Boolean(chosen?.dataThrough) && !chosen?.isOpen;

  let title = DESTINATION_TITLE;
  let headline = FN_UTILS_NUMBERS.formatCurrency(insights.spending.expense);
  let direction = '';
  if (kind === CHANGE_KIND.average && delta !== null) {
    title = CHANGES_TITLE;
    headline = FN_UTILS_NUMBERS.formatCurrency(Math.abs(delta));
    if (delta > 0) {
      headline = `+ ${headline}`;
      direction = DELTA_ARROWS.up.label;
    }
    if (delta < 0) {
      headline = `− ${headline}`;
      direction = DELTA_ARROWS.down.label;
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="flex flex-col items-start gap-1">
        <p className="text-2xl font-bold tabular-nums">
          {direction && <span className="sr-only">{direction} </span>}
          {headline}
        </p>
        <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
          {pill && <DeltaPill pill={pill} />}
          {note && <span>{note}</span>}
        </p>
        {isLate && (
          <Link
            href={ROUTES.CHECK_IN}
            className="text-primary-strong inline-flex min-h-11 items-center text-sm font-medium underline-offset-2 hover:underline md:min-h-8"
          >
            {CHECK_IN_LABEL}
          </Link>
        )}
      </div>
      {rows.length === 0 && <p className="text-muted-foreground text-sm">{NO_SPENDING_MESSAGE}</p>}
      {rows.length > 0 && (
        <ul className="divide-y">
          {rows.map((change) => {
            const id = selectionId(change.categoryId);
            return (
              <li key={change.categoryId}>
                <button
                  type="button"
                  data-category-row={id}
                  onClick={() => onSelect(id)}
                  className="hover:bg-muted focus-visible:outline-ring flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-left text-sm focus-visible:outline-2 md:min-h-9"
                >
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: change.color }}
                  />
                  <span className="min-w-0 flex-1 truncate">{change.name}</span>{' '}
                  <PanelRowDelta change={change} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {refund > 0 && (
        <p className="text-muted-foreground text-xs tabular-nums">
          {`− ${FN_UTILS_NUMBERS.formatCurrency(refund)} ${REFUNDS_SUFFIX}`}
        </p>
      )}
    </div>
  );
};
