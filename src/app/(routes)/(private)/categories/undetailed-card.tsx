import { SwapFade } from '@/components/motions/swap-fade';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { IUndetailedCardProps } from '@/types/routes-categories.type';
import { ReceiptText, Upload } from 'lucide-react';
import Link from 'next/link';
import { UNDETAILED_NAME } from '../insights/insights.constant';
import { UndetailedShares } from './undetailed-shares';
import {
  CARD_CHIP_CLASS,
  CHOSEN_CLASS,
  COVER_BUTTON_CLASS,
  SEND_BILL_LABEL,
  UNPOSTED_BILL_WORDS,
} from './category.constant';
import { describeUndetailed } from './category-view.helpers';
import { wholeMoney } from './category.helpers';

export const UndetailedCard = ({
  undetailed,
  periodId,
  isSelected,
  onSelect,
}: IUndetailedCardProps) => (
  <li
    data-category-item={UNDETAILED_ID}
    className={cn(
      'glass relative flex min-w-0 flex-col rounded-[18px] border border-dashed',
      isSelected && CHOSEN_CLASS
    )}
  >
    <button
      type="button"
      data-category-tile={UNDETAILED_ID}
      aria-label={describeUndetailed(undetailed)}
      aria-pressed={isSelected}
      title={`${UNDETAILED_NAME} ${FN_UTILS_NUMBERS.formatCurrency(undetailed.amount)}`}
      onClick={() => onSelect(UNDETAILED_ID)}
      className={COVER_BUTTON_CLASS}
    />
    <div
      aria-hidden
      className="pointer-events-none relative flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-4 pb-2 max-[1439px]:gap-1 max-[1439px]:p-3.5 max-[1439px]:pb-1.5 max-tablet:p-3 max-tablet:pb-2"
    >
      <div className="flex min-w-0 items-center gap-3 max-tablet:flex-col max-tablet:items-start max-tablet:gap-1.5">
        <span
          className={cn(
            'flex shrink-0 items-center justify-center bg-muted text-muted-foreground',
            CARD_CHIP_CLASS
          )}
        >
          <ReceiptText className="size-5" />
        </span>
        <span className="max-w-full truncate text-[17px] font-semibold max-tablet:text-[15px]">
          {UNDETAILED_NAME}
        </span>
      </div>
      <SwapFade swapKey={periodId || ''} className="flex shrink-0">
        <span className="text-[28px] font-semibold tracking-tight whitespace-nowrap tabular-nums max-[1439px]:text-2xl max-tablet:text-xl">
          {wholeMoney(undetailed.amount)}
        </span>
      </SwapFade>
      <span className="line-clamp-2 shrink-0 text-sm leading-snug text-muted-foreground max-[1439px]:line-clamp-1 max-[1439px]:text-xs max-tablet:line-clamp-2 max-tablet:text-[13px]">
        {UNPOSTED_BILL_WORDS}
      </span>
      <SwapFade swapKey={periodId || ''} className="flex flex-1 flex-col">
        <UndetailedShares undetailed={undetailed} />
      </SwapFade>
    </div>
    <Link
      href={ROUTES.CHECK_IN}
      className="relative mx-4 mb-4 flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border bg-card text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid max-[1439px]:mx-3.5 max-[1439px]:mb-3.5 max-[1439px]:h-7 max-tablet:mx-3 max-tablet:mb-3 max-tablet:h-9"
    >
      <Upload aria-hidden className="size-4" />
      {SEND_BILL_LABEL}
    </Link>
  </li>
);
