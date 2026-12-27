import { BaseDialog } from '@/components/portals/base-dialog';
import { cn } from '@/lib/utils';
import type { IFreeBalanceBreakdownDialogProps } from '@/types/components-cards.type';
import { FreeBalanceBreakdown } from './free-balance-breakdown';
import {
  FREE_BALANCE_DIALOG_TITLE,
  FREE_BALANCE_DIALOG_TRIGGER,
} from './free-balance-breakdown.constant';

export const FreeBalanceBreakdownDialog = ({
  forecast,
  className,
}: IFreeBalanceBreakdownDialogProps) => (
  <BaseDialog
    title={FREE_BALANCE_DIALOG_TITLE}
    trigger={
      <button
        type="button"
        className={cn(
          'inline-flex min-h-11 w-full cursor-pointer items-center justify-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline sm:min-h-6',
          className
        )}
      >
        {FREE_BALANCE_DIALOG_TRIGGER}
      </button>
    }
  >
    <FreeBalanceBreakdown forecast={forecast} alwaysOpen />
  </BaseDialog>
);
