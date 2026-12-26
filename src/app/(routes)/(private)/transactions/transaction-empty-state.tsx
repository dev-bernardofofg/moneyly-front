'use client';

import Link from 'next/link';
import { Receipt, SearchX } from 'lucide-react';
import { BaseButton } from '@/components/clickable/base-button';
import { EmptyState } from '@/components/states/empty-state';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import type { ITransactionEmptyStateProps } from '@/types/routes-transactions.type';
import { TRANSACTION_EMPTY_COPY } from './transaction.constant';

export const TransactionEmptyState = ({
  hasFilters,
  hasPeriod,
  onClearFilters,
  onShowAllPeriods,
  onCreate,
}: ITransactionEmptyStateProps) => {
  if (hasFilters) {
    return (
      <EmptyState Icon={SearchX} className="m-4" {...TRANSACTION_EMPTY_COPY.filters}>
        <BaseButton type="button" onClick={onClearFilters}>
          Limpar filtros
        </BaseButton>
      </EmptyState>
    );
  }

  const createButton = (
    <BaseButton type="button" clickAction="create" onClick={onCreate}>
      Nova transação
    </BaseButton>
  );

  if (hasPeriod) {
    return (
      <EmptyState Icon={Receipt} className="m-4" {...TRANSACTION_EMPTY_COPY.period}>
        <BaseButton type="button" variant="outline" onClick={onShowAllPeriods}>
          Ver todos os períodos
        </BaseButton>
        {createButton}
      </EmptyState>
    );
  }

  return (
    <EmptyState Icon={Receipt} className="m-4" {...TRANSACTION_EMPTY_COPY.all}>
      <Link href={ROUTES.CHECK_IN} className={buttonVariants({ variant: 'outline' })}>
        Fazer check-in
      </Link>
      {createButton}
    </EmptyState>
  );
};
