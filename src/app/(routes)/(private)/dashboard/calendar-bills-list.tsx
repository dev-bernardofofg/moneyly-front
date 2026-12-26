import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import type { ICalendarBillsListProps } from '@/types/routes-dashboard.type';
import Link from 'next/link';
import { BillRow } from './bill-row';
import { BILLS_IN_CALENDAR_CAPTION, CARD_BILLS_NEUTRAL_TITLE } from './card-bills.constant';
import { billKey, billsHeading } from './card-bills.helpers';
import { predictedCharges, previousCredit } from './period-calendar.helpers';

export const CalendarBillsList = ({
  data,
  bills,
  events,
  loading,
  error,
  onRetry,
}: ICalendarBillsListProps) => {
  const hasCards = !loading && !error && data !== undefined && data.bills.length > 0;
  let title: string = CARD_BILLS_NEUTRAL_TITLE;
  if (hasCards) title = billsHeading(data.mode).title;

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {hasCards && (
          <Link
            href={ROUTES.CARD_BILLS}
            className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Ver histórico
          </Link>
        )}
      </div>

      {loading ? (
        <div className="mt-2 space-y-3" aria-label="Carregando faturas">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : error || !data ? (
        <BlockError message="Não foi possível carregar as faturas." onRetry={onRetry} />
      ) : data.bills.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">
          Nenhum cartão cadastrado.{' '}
          <Link
            href={ROUTES.ACCOUNTS}
            className="font-medium text-primary-strong underline-offset-2 hover:underline"
          >
            Cadastre um cartão
          </Link>{' '}
          para ver as faturas por categoria.
        </p>
      ) : (
        <>
          <p className="sr-only">{billsHeading(data.mode).caption}</p>
          <div className="mb-3 mt-1">
            <p className="text-2xl font-semibold tabular-nums">
              {FN_UTILS_NUMBERS.formatCurrency(data.total)}
            </p>
            {bills.length < data.bills.length && (
              <p className="text-sm text-muted-foreground">{BILLS_IN_CALENDAR_CAPTION}</p>
            )}
          </div>
          {bills.length > 0 && (
            <ul aria-label="Faturas por vencimento">
              {bills.map((bill) => (
                <BillRow
                  key={billKey(bill)}
                  bill={bill}
                  predicted={predictedCharges(bill, events)}
                  credit={previousCredit(bill, events)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
};
