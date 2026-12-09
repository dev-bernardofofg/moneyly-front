'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseStats } from '@/components/stats/base-stats';
import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { Header } from '@/components/layout/header';
import { cn } from '@/lib/utils';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { UpsertTransactionForm } from '@/forms/upsert-transaction.form';
import type { Transaction } from '@/api/generated';
import { GetTransactionsQueryParamsTypeEnumKey } from '@/api/generated/types/GetTransactions';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TransactionTable } from '@/app/(routes)/(private)/transactions/transaction.table';
import { TRANSACTION_STATS_INTERATOR, useTransactionsAction } from './transaction.action';
import { ExportCsvButton } from './export-csv-button';
import { ExportCsvForm } from './export-csv-form';
import { AccountFilter } from './account-filter';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';
import { Download, FileUp, Plus, Scale } from 'lucide-react';
import Link from 'next/link';

const TransactionsPage = () => {
  const {
    data: transactions,
    isLoading,
    paginationParams,
    setPaginationParams,
    typeFilter,
    setTypeFilter,
    accountFilter,
    setAccountFilter,
    allPeriods,
    setAllPeriods,
  } = useTransactionsAction();
  let typeFilterValue = 'all';
  if (typeFilter != null) typeFilterValue = typeFilter;
  let items: Transaction[] = [];
  if (transactions?.data != null) items = transactions.data;
  let total = 0;
  if (transactions?.pagination?.total != null) total = transactions.pagination.total;
  let totalPages = 0;
  if (transactions?.pagination?.totalPages != null) totalPages = transactions.pagination.totalPages;

  return (
    <Fade>
      <Header
        title="Transações"
        actions={[
          <Select
            key="type-filter"
            value={typeFilterValue}
            onValueChange={(v) =>
              setTypeFilter(v === 'all' ? undefined : (v as GetTransactionsQueryParamsTypeEnumKey))
            }
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="income">Entradas</SelectItem>
              <SelectItem value="expense">Saídas</SelectItem>
            </SelectContent>
          </Select>,
          <AccountFilter key="account-filter" value={accountFilter} onChange={setAccountFilter} />,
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
            title="Nova transação"
            description="Adicione uma nova transação"
            trigger={<BaseButton clickAction="create">Nova transação</BaseButton>}
          >
            <UpsertTransactionForm />
          </BaseDialog>,
        ]}
        mobileHeaderActions={[
          <AccountFilter
            key="account-filter-mobile"
            className="w-36"
            value={accountFilter}
            onChange={setAccountFilter}
          />,
          <Select
            key="type-filter-mobile"
            value={typeFilterValue}
            onValueChange={(v) =>
              setTypeFilter(v === 'all' ? undefined : (v as GetTransactionsQueryParamsTypeEnumKey))
            }
          >
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="income">Entradas</SelectItem>
              <SelectItem value="expense">Saídas</SelectItem>
            </SelectContent>
          </Select>,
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
            dialogTitle: 'Nova transação',
            dialogDescription: 'Adicione uma nova transação',
            children: <UpsertTransactionForm />,
          },
        ]}
      />
      <StaggeredFade
        variant="page"
        className="grid grid-rows-[auto_auto_1fr]"
        itemClassNames={['min-w-0', undefined, 'overflow-y-hidden size-full']}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className={cn('min-w-0 flex-1', allPeriods && 'pointer-events-none opacity-50')}>
            <PeriodNavigatorWrapper />
          </div>
          <BaseButton
            type="button"
            variant={allPeriods ? 'default' : 'outline'}
            aria-pressed={allPeriods}
            onClick={() => setAllPeriods((current) => !current)}
          >
            Todos os períodos
          </BaseButton>
        </div>
        <StaggeredFade className="grid grid-cols-1 md:grid-cols-3 gap-2">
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
              />
            );
          })}
          <BaseStats
            name="Resultado do período"
            value={
              (transactions?.summary?.totalIncome || 0) - (transactions?.summary?.totalExpense || 0)
            }
            Icon={Scale}
            description="Entradas menos saídas"
            isMonetary
            variant="neutral"
            loading={isLoading}
          />
        </StaggeredFade>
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
        />
      </StaggeredFade>
    </Fade>
  );
};

export default TransactionsPage;
