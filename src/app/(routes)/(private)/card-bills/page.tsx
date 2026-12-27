'use client';

import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { SwapFade } from '@/components/motions/swap-fade';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { BILLS_ERROR_MESSAGE } from '@/constants/card-bills.constant';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { BillDetail } from './bill-detail';
import { useCardBillsAction } from './card-bills.action';
import { ACCOUNTS_ERROR_MESSAGE, HISTORY_ERROR_MESSAGE } from './card-bills.constant';
import { CardTiles } from './card-tiles';
import { InstallmentTracks } from './installment-tracks';
import { MonthColumns } from './month-columns';

const CardBillsPage = () => {
  const {
    cards,
    cardId,
    selectCard,
    tiles,
    total,
    owedDue,
    shownName,
    selectedBill,
    selectBill,
    keepBill,
    billsLoading,
    billsError,
    retryBills,
    accountsLoading,
    accountsError,
    retryAccounts,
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
      {/* grid-cols-1 = minmax(0, 1fr): sem ele as colunas dos meses esticam a página em vez de rolar. */}
      <div className="grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4">
        {accountsLoading && <Skeleton className="h-10 w-64" aria-label="Carregando cartões" />}
        {accountsError && <BlockError message={ACCOUNTS_ERROR_MESSAGE} onRetry={retryAccounts} />}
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
            {billsError && <BlockError message={BILLS_ERROR_MESSAGE} onRetry={retryBills} />}
            <CardTiles
              cards={tiles}
              value={cardId}
              total={total}
              isLoading={billsLoading}
              onChange={selectCard}
            />
            {historyError && <BlockError message={HISTORY_ERROR_MESSAGE} onRetry={retryHistory} />}
            {!historyError && !history && historyLoading && (
              <Skeleton className="h-64 w-full" aria-label="Carregando histórico" />
            )}
            {history && (
              <div
                aria-busy={historyStale}
                // Ainda é o cartão anterior: sem clique nem foco até o novo chegar.
                inert={historyStale}
                className={cn(
                  'grid grid-cols-1 gap-3 transition-opacity duration-200 motion-reduce:transition-none',
                  historyStale && 'opacity-60'
                )}
              >
                {selectedBill && (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                    <div className="min-w-0 lg:col-span-3">
                      <MonthColumns
                        bills={history.bills}
                        owedDue={owedDue}
                        value={selectedBill.dueDate}
                        onChange={selectBill}
                      />
                    </div>
                    {/* As colunas ficam fora da troca, para deslizar até os valores novos. */}
                    <SwapFade
                      swapKey={`${history.accountId}:${selectedBill.dueDate}`}
                      className="min-w-0 lg:col-span-2"
                    >
                      <BillDetail
                        accountId={history.accountId}
                        cardName={shownName}
                        disabled={historyStale}
                        bill={selectedBill}
                        bills={history.bills}
                        items={history.installmentItems}
                        owedDue={owedDue}
                        onMark={keepBill}
                      />
                    </SwapFade>
                  </div>
                )}
                {/* A troca também fecha a lista de concluídas do cartão anterior. */}
                <SwapFade swapKey={history.accountId} className="min-w-0">
                  <InstallmentTracks items={history.installmentItems} owedDue={owedDue} />
                </SwapFade>
              </div>
            )}
          </>
        )}
      </div>
    </Fade>
  );
};

export default CardBillsPage;
