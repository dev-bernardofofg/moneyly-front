'use client';

import { Section } from '@/components/cards/section';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { BarChart3, ListOrdered } from 'lucide-react';
import Link from 'next/link';
import { BillHistoryChart } from './bill-history-chart';
import { useCardBillsAction } from './card-bills.action';
import { NO_FORECAST_HINT } from './card-bills.constant';
import { CardSelect } from './card-select';
import { InstallmentItemsTable } from './installment-items-table';

const CardBillsPage = () => {
  const {
    cards,
    cardId,
    selectCard,
    accountsLoading,
    accountsError,
    history,
    historyLoading,
    historyStale,
    historyError,
    retryHistory,
  } = useCardBillsAction();
  const hasCards = cards.length > 0;

  return (
    <Fade>
      <Header title="Faturas" />
      {/* grid-cols-1 = minmax(0, 1fr): sem ele a tabela larga estica a página em vez de rolar no card. */}
      <div className="grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4">
        {accountsLoading && <Skeleton className="h-10 w-64" aria-label="Carregando cartões" />}
        {accountsError && <BlockError message="Não foi possível carregar os cartões." />}
        {!accountsLoading && !accountsError && !hasCards && (
          <p className="py-4 text-sm text-muted-foreground">
            Nenhum cartão cadastrado.{' '}
            <Link
              href={ROUTES.ACCOUNTS}
              className="font-medium text-primary-strong underline-offset-2 hover:underline"
            >
              Cadastre um cartão
            </Link>{' '}
            para ver o histórico das faturas.
          </p>
        )}
        {hasCards && (
          <>
            <CardSelect cards={cards} value={cardId} onChange={selectCard} />
            {historyError && (
              <BlockError
                message="Não foi possível carregar o histórico das faturas."
                onRetry={retryHistory}
              />
            )}
            {!historyError && !history && historyLoading && (
              <Skeleton className="h-64 w-full" aria-label="Carregando histórico" />
            )}
            {!historyError && history && (
              <div className={cn('grid grid-cols-1 gap-3', historyStale && 'opacity-60')}>
                <Section Icon={BarChart3} title="Histórico das faturas">
                  <BillHistoryChart bills={history.bills} />
                </Section>
                <Section Icon={ListOrdered} title="Compras parceladas">
                  <InstallmentItemsTable bills={history.bills} items={history.installmentItems} />
                  {history.installmentItems.length === 0 && (
                    <p className="text-xs text-muted-foreground">{NO_FORECAST_HINT}</p>
                  )}
                </Section>
              </div>
            )}
          </>
        )}
      </div>
    </Fade>
  );
};

export default CardBillsPage;
