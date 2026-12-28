'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseStats } from '@/components/stats/base-stats';
import { PeriodRow } from '@/components/layout/period-row';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import type { TransactionListItem } from '@/api/generated';
import { TransactionTable } from '@/app/(routes)/(private)/transactions/transaction.table';
import { TRANSACTION_STATS_INTERATOR, useTransactionsAction } from './transaction.action';
import { ExportCsvButton } from './export-csv-button';
import { ExportCsvForm } from './export-csv-form';
import { AccountFilter } from './account-filter';
import { DateRangeFilter } from './date-range-filter';
import { TransactionTypeFilter } from './transaction-type-filter';
import { CardUnpostedLine } from './card-unposted-line';
import { CategoryFilterChip } from './category-filter-chip';
import { BlockError } from '@/components/states/block-error';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { Download, FileUp, Plus, Scale } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { TransactionEmptyState } from './transaction-empty-state';
import { NEW_TRANSACTION_DIALOG } from './transaction.constant';

const TransactionsPage = () => {
  const {
    data: transactions,
    isLoading,
    hasError,
    retry,
    paginationParams,
    setPaginationParams,
    typeFilter,
    setTypeFilter,
    accountFilter,
    setAccountFilter,
    categoryFilter,
    removeCategoryFilter,
    sort,
    setSort,
    allPeriods,
    setAllPeriods,
    hasFilters,
    hasPeriod,
    clearFilters,
    dateRange,
    setDateRange,
  } = useTransactionsAction();
  const [isCreateOpen, setCreateOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  // O botão clicado no estado vazio some no refetch: o foco vai para a lista, que permanece.
  const focusList = () => listRef.current?.focus();
  let items: TransactionListItem[] = [];
  if (transactions?.data != null) items = transactions.data;
  let total = 0;
  if (transactions?.pagination?.total != null) total = transactions.pagination.total;
  let totalPages = 0;
  if (transactions?.pagination?.totalPages != null) totalPages = transactions.pagination.totalPages;
  let cardUnposted = 0;
  if (transactions?.summary?.cardUnposted != null) cardUnposted = transactions.summary.cardUnposted;
  // Com total > 0 a página vazia fica com a mensagem padrão da tabela: há itens em outra página.
  let emptyState: React.ReactNode;
  if (total === 0) {
    emptyState = (
      <TransactionEmptyState
        hasFilters={hasFilters}
        hasPeriod={hasPeriod}
        onClearFilters={() => {
          clearFilters();
          focusList();
        }}
        onShowAllPeriods={() => {
          setAllPeriods(true);
          focusList();
        }}
        onCreate={() => setCreateOpen(true)}
      />
    );
  }
  const periodDisabled = allPeriods || dateRange != null;
  let resultName = 'Resultado do período';
  if (dateRange) resultName = 'Resultado do intervalo';

  return (
    <Fade>
      <Header
        title="Transações"
        showPeriod
        periodDisabled={periodDisabled}
        actions={[
          <ExportCsvButton key="export-csv" />,
          <Link
            key="check-in-link"
            href={ROUTES.CHECK_IN}
            className={buttonVariants({ variant: 'outline' })}
          >
            Fazer check-in
          </Link>,
          <BaseDialog
            key="new-transaction-dialog"
            title={NEW_TRANSACTION_DIALOG.title}
            description={NEW_TRANSACTION_DIALOG.description}
            trigger={<BaseButton clickAction="create">Nova transação</BaseButton>}
          >
            <UpsertTransactionForm />
          </BaseDialog>,
        ]}
        fabActions={[
          {
            icon: Download,
            label: 'Exportar CSV',
            dialogTitle: 'Exportar transações',
            dialogDescription: 'Escolha o período e o tipo de transação para exportar.',
            children: <ExportCsvForm />,
          },
          {
            icon: FileUp,
            label: 'Fazer check-in',
            href: ROUTES.CHECK_IN,
          },
          {
            icon: Plus,
            label: 'Nova transação',
            dialogTitle: NEW_TRANSACTION_DIALOG.title,
            dialogDescription: NEW_TRANSACTION_DIALOG.description,
            children: <UpsertTransactionForm />,
          },
        ]}
      />
      <StaggeredFade
        variant="page"
        className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_auto_1fr] gap-3"
        itemClassNames={['min-w-0 tablet:-mb-3', undefined, undefined, undefined]}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-full sm:basis-0 tablet:hidden">
            <PeriodRow disabled={periodDisabled} />
          </div>
        </div>
        <StaggeredFade
          className="grid grid-cols-2 gap-3 md:grid-cols-3"
          itemClassNames={[undefined, undefined, 'col-span-2 md:col-span-1']}
        >
          {TRANSACTION_STATS_INTERATOR.map((stat) => {
            let value = 0;
            if (transactions?.summary?.[stat.indicator] != null) {
              value = transactions.summary[stat.indicator];
            }
            return (
              <BaseStats
                key={stat.indicator}
                name={stat.name}
                value={value}
                Icon={stat.icon}
                description={stat.description}
                isMonetary={stat.isMonetary}
                variant={stat.variant}
                loading={isLoading}
                unavailable={hasError}
              />
            );
          })}
          <BaseStats
            name={resultName}
            value={
              (transactions?.summary?.totalIncome || 0) - (transactions?.summary?.totalExpense || 0)
            }
            Icon={Scale}
            description="Entradas menos saídas"
            isMonetary
            variant="highlight"
            loading={isLoading}
            unavailable={hasError}
          />
        </StaggeredFade>
        <div className="grid grid-cols-2 gap-2 tablet:flex tablet:flex-wrap tablet:items-center tablet:gap-3">
          <div className="col-span-2">
            <TransactionTypeFilter value={typeFilter} onChange={setTypeFilter} />
          </div>
          {categoryFilter && (
            <CategoryFilterChip
              className="col-span-2 justify-self-start"
              categoryId={categoryFilter}
              rows={items}
              onRemove={() => {
                removeCategoryFilter();
                focusList();
              }}
            />
          )}
          <DateRangeFilter className="col-span-2" value={dateRange} onChange={setDateRange} />
          <AccountFilter
            className="h-10 w-full tablet:w-auto tablet:min-w-44"
            value={accountFilter}
            onChange={setAccountFilter}
          />
          <BaseButton
            className="px-2 tablet:ml-auto tablet:px-4"
            type="button"
            variant={allPeriods ? 'default' : 'outline'}
            aria-pressed={allPeriods}
            onClick={() => setAllPeriods(!allPeriods)}
          >
            Todos os períodos
          </BaseButton>
        </div>
        {/* Um filho só: o grid tem 4 linhas fixas e a da tabela é a 1fr. */}
        <div
          ref={listRef}
          tabIndex={-1}
          role="region"
          aria-label="Lista de transações"
          className="flex min-w-0 flex-col gap-3 rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {!isLoading && !hasError && cardUnposted > 0 && (
            <CardUnpostedLine amount={cardUnposted} />
          )}
          {hasError ? (
            <BlockError message="Não foi possível carregar as transações." onRetry={retry} />
          ) : (
            <TransactionTable
              isLoading={isLoading}
              transactions={items}
              tableOptions={{
                pagination: {
                  ...paginationParams,
                  total,
                  totalPages,
                },
              }}
              onPaginationChange={setPaginationParams}
              emptyState={emptyState}
              sort={sort}
              onSortChange={setSort}
              categoryFilter={categoryFilter}
              onRowLeave={() => listRef.current?.focus({ preventScroll: true })}
            />
          )}
        </div>
      </StaggeredFade>
      {/* Fora do estado vazio: ele some quando a lista muda e levaria o form junto. */}
      <BaseDialog
        title={NEW_TRANSACTION_DIALOG.title}
        description={NEW_TRANSACTION_DIALOG.description}
        open={isCreateOpen}
        onOpenChange={setCreateOpen}
        onCloseAutoFocus={focusList}
        trigger={null}
      >
        <UpsertTransactionForm />
      </BaseDialog>
    </Fade>
  );
};

export default TransactionsPage;
