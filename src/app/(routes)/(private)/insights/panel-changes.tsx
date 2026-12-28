'use client';

import { DeltaPill } from '@/components/cards/delta-pill';
import { DELTA_ARROWS } from '@/components/cards/delta-pill.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import type { IPanelSummaryProps } from '@/types/routes-insights.type';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import {
  CHANGE_KIND,
  CHANGES_TITLE,
  CHECK_IN_LABEL,
  DESTINATION_TITLE,
  NO_SPENDING_MESSAGE,
  OTHERS_COLOR,
  REFUNDS_SUFFIX,
  restLabel,
} from './insights.constant';
import { PanelDot } from './panel-dot';
import { PanelLink } from './panel-link';
import { PanelRowButton } from './panel-row-button';
import { PanelRowDelta } from './panel-row-delta';
import {
  changeList,
  chosenItem,
  selectionId,
  totalAverageNote,
  totalChange,
} from './panel-comparison.helpers';
import { refundOf } from './panel.helpers';

export const PanelChanges = ({ insights, river, onSelect }: IPanelSummaryProps) => {
  const { kind, delta, pill, note } = totalChange(insights);
  const { rows, rest } = changeList(insights, river);
  const averageNote = totalAverageNote(insights);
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
        {averageNote && <p className="text-muted-foreground text-xs tabular-nums">{averageNote}</p>}
        {isLate && <PanelLink href={ROUTES.CHECK_IN}>{CHECK_IN_LABEL}</PanelLink>}
      </div>
      {rows.length === 0 && <p className="text-muted-foreground text-sm">{NO_SPENDING_MESSAGE}</p>}
      {rows.length > 0 && (
        <ul className="divide-y">
          {rows.map((change) => {
            const id = selectionId(change.categoryId);
            return (
              <li key={change.categoryId}>
                <PanelRowButton
                  rowId={id}
                  name={change.name}
                  color={change.color}
                  dashed={id === UNDETAILED_ID}
                  onSelect={onSelect}
                >
                  <PanelRowDelta change={change} />
                </PanelRowButton>
              </li>
            );
          })}
          {rest && (
            <li className="flex min-h-11 items-center gap-2 px-1.5 text-sm md:min-h-9">
              <PanelDot color={OTHERS_COLOR} />
              <span className="text-muted-foreground min-w-0 flex-1 truncate">
                {restLabel(rest.count)}
              </span>{' '}
              <span className="shrink-0 font-semibold tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(rest.amount)}
              </span>
            </li>
          )}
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
