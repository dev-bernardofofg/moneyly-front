'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import type { IPanelUndetailedProps } from '@/types/routes-insights.type';
import {
  CARD_UNPOSTED_CATEGORY_ID,
  CHECK_IN_LABEL,
  NOTHING_IN_PERIOD_MESSAGE,
  OTHERS_COLOR,
  UNDETAILED_NAME,
} from './insights.constant';
import { PanelLink } from './panel-link';
import { PanelHeading } from './panel-heading';
import { amountIn, chosenItem } from './panel-comparison.helpers';
import { UndetailedCards } from './undetailed-cards';

export const PanelUndetailed = ({ insights, onBack }: IPanelUndetailedProps) => {
  const total = amountIn(chosenItem(insights), CARD_UNPOSTED_CATEGORY_ID);

  return (
    <div className="flex flex-col gap-3">
      <PanelHeading title={UNDETAILED_NAME} color={OTHERS_COLOR} dashed onBack={onBack} />
      <p className="text-2xl font-bold tabular-nums">{FN_UTILS_NUMBERS.formatCurrency(total)}</p>
      {total === 0 && <p className="text-muted-foreground text-sm">{NOTHING_IN_PERIOD_MESSAGE}</p>}
      {total > 0 && <UndetailedCards period={insights.period} total={total} />}
      <PanelLink href={ROUTES.CHECK_IN}>{CHECK_IN_LABEL}</PanelLink>
    </div>
  );
};
