'use client';

import { SwapFade } from '@/components/motions/swap-fade';
import { Button } from '@/components/ui/button';
import { UNDETAILED_ID } from '@/constants/insights.constant';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { IUndetailedPanelProps } from '@/types/routes-categories.type';
import { ReceiptText, Upload } from 'lucide-react';
import Link from 'next/link';
import { UNDETAILED_NAME } from '../insights/insights.constant';
import { SEND_BILL_LABEL, UNDETAILED_HINT } from './category.constant';
import { UndetailedBills } from './undetailed-bills';

export const UndetailedPanel = ({ amount, period, isStale, onKeep }: IUndetailedPanelProps) => (
  <div
    aria-busy={isStale}
    onFocusCapture={() => onKeep(UNDETAILED_ID)}
    className={cn(
      'flex min-h-full flex-1 flex-col gap-3 transition-opacity duration-200 motion-reduce:transition-none',
      isStale && 'opacity-60'
    )}
  >
    <div className="flex items-center gap-3">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-muted text-muted-foreground">
        <ReceiptText aria-hidden className="size-6" />
      </span>
      <h2 className="text-xl leading-tight font-semibold">{UNDETAILED_NAME}</h2>
    </div>
    <SwapFade swapKey={period.id}>
      <p className="text-[32px] leading-tight font-semibold tabular-nums">
        {FN_UTILS_NUMBERS.formatCurrency(amount)}
      </p>
    </SwapFade>
    <p className="text-sm text-muted-foreground">{UNDETAILED_HINT}</p>
    <UndetailedBills period={period} total={amount} />
    <div data-category-actions className="mt-auto">
      <Button asChild className="h-11 w-full md:h-[42px]">
        <Link href={ROUTES.CHECK_IN}>
          <Upload aria-hidden className="size-4" />
          {SEND_BILL_LABEL}
        </Link>
      </Button>
    </div>
  </div>
);
