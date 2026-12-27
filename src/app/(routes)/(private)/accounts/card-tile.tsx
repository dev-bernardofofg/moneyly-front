import { BaseDialog } from '@/components/portals/base-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { limitUsedPct } from '@/components/cards/card-limit.helpers';
import {
  LIMIT_SUFFIX,
  LOADING_LABEL,
  UNAVAILABLE_AMOUNT,
  UNAVAILABLE_LABEL,
} from '@/constants/card-bills.constant';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cardBillsHref } from '@/lib/search-params';
import type { ICardTileProps } from '@/types/routes-accounts.type';
import Link from 'next/link';
import { AccountActions } from './account-actions';
import { ASK_LIMIT_LABEL, cardDaysLabel, EDIT_ACCOUNT_LABEL } from './accounts.constant';
import { CardGauge } from './card-gauge';

export const CardTile = ({ card, bill, isLoading, isRemoving, onRemove }: ICardTileProps) => {
  // Se há limite vem da conta: com as faturas fora do ar ninguém é convidado a informar de novo.
  const hasLimit = card.creditLimit != null;
  let amount = UNAVAILABLE_AMOUNT;
  let spokenAmount = UNAVAILABLE_LABEL;
  if (isLoading) spokenAmount = LOADING_LABEL;
  let usedPct: number | null = null;
  if (bill) {
    amount = FN_UTILS_NUMBERS.formatCurrency(bill.total);
    spokenAmount = amount;
    usedPct = limitUsedPct(bill.limit);
  }
  let days: string | null = null;
  if (card.closingDay != null && card.dueDay != null) {
    days = cardDaysLabel(card.closingDay, card.dueDay);
  }
  const spoken = [card.name, spokenAmount];
  if (usedPct !== null) spoken.push(`${usedPct}% ${LIMIT_SUFFIX}`);
  if (days) spoken.push(days);

  return (
    <li className="glass relative flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-2.5">
      <Link
        href={cardBillsHref({ card: card.id })}
        aria-label={spoken.join(', ')}
        title={card.name}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
      />
      {hasLimit ? (
        <CardGauge usedPct={usedPct} />
      ) : (
        <BaseDialog
          title={EDIT_ACCOUNT_LABEL}
          description={card.name}
          trigger={
            <button
              type="button"
              aria-label={`${ASK_LIMIT_LABEL}, ${card.name}`}
              className="relative z-10 min-h-16 w-20 shrink-0 rounded-xl border border-dashed text-xs font-medium text-primary-strong hover:bg-muted"
            >
              {ASK_LIMIT_LABEL}
            </button>
          }
        >
          <UpsertAccountForm account={card} />
        </BaseDialog>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex min-h-10 items-center justify-between gap-1">
          <span aria-hidden className="truncate text-sm font-semibold">
            {card.name}
          </span>
          <div className="-mr-1.5">
            <AccountActions account={card} isRemoving={isRemoving} onRemove={onRemove} />
          </div>
        </div>
        {isLoading ? (
          <Skeleton className="h-7 w-24" />
        ) : (
          <p aria-hidden className="whitespace-nowrap text-lg font-bold tabular-nums">
            {amount}
          </p>
        )}
        {days && (
          <p aria-hidden className="text-xs text-muted-foreground">
            {days}
          </p>
        )}
      </div>
    </li>
  );
};
