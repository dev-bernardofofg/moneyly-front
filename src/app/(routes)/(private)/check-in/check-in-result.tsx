'use client';

import { CategoryBlocks } from '@/components/cards/category-blocks';
import { rankAmounts } from '@/components/cards/category-ranking.helpers';
import { DeltaPill } from '@/components/cards/delta-pill';
import { FreeBalanceGauge } from '@/components/cards/free-balance-gauge';
import { GAUGE_LONG_AMOUNT_LENGTH } from '@/components/cards/free-balance-gauge.constant';
import { describeGauge } from '@/components/cards/free-balance-gauge.helpers';
import { Section } from '@/components/cards/section';
import { BaseButton } from '@/components/clickable/base-button';
import { buttonVariants } from '@/components/ui/button';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { ICheckInResultProps } from '@/types/routes-check-in.type';
import Link from 'next/link';
import { CheckInResultList } from './check-in-result-list';
import { describeBalanceChange } from './check-in-result.helpers';
import { CATEGORIES_MISSING_MESSAGE } from './check-in.constant';
import { describeOpenBillCheck, describeSavingsCheck, spentByCategory } from './check-in.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

export const CheckInResult = ({
  balance,
  files,
  categoryNames,
  savingsChecks,
  openBillChecks,
  onRestart,
}: ICheckInResultProps) => {
  let names = new Map<string, string>();
  if (categoryNames) names = categoryNames;
  const ranking = rankAmounts(spentByCategory(files, names));
  const pill = describeBalanceChange(balance);
  const { before, after } = balance;

  let spending = <CategoryBlocks ranking={ranking} label="O que entrou" />;
  if (!categoryNames) {
    spending = <p className="py-4 text-sm text-muted-foreground">{CATEGORIES_MISSING_MESSAGE}</p>;
  }
  if (ranking.length === 0) {
    spending = <p className="py-4 text-sm text-muted-foreground">Nenhum gasto novo</p>;
  }

  let gauge = (
    <p role="alert" className="text-sm text-expense-strong">
      Importação concluída, mas não foi possível atualizar o Saldo Livre.
    </p>
  );
  if (after !== null) {
    const amount = money(after.total);
    gauge = (
      <>
        <FreeBalanceGauge fill={after.fill} label={describeGauge(after.total, after.fill)}>
          <p className="text-sm text-muted-foreground">Saldo Livre</p>
          <p
            className={cn(
              amount.length >= GAUGE_LONG_AMOUNT_LENGTH ? 'text-[8.5cqw]' : 'text-[10cqw]',
              // leading-none vem depois do tamanho: antes dele o tailwind-merge descarta.
              'font-semibold leading-none tracking-[-0.02em] tabular-nums',
              after.total < 0 && 'text-expense-strong'
            )}
          >
            {amount}
          </p>
        </FreeBalanceGauge>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {before !== null && <p className="text-muted-foreground">antes {money(before)}</p>}
          {pill && <DeltaPill pill={pill} />}
        </div>
      </>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Section title="O que entrou">
        <div className="space-y-3">
          {spending}
          <CheckInResultList
            label="Caixinhas conferidas"
            checks={savingsChecks}
            describeCheck={describeSavingsCheck}
          />
          <CheckInResultList
            label="Faturas abertas informadas"
            checks={openBillChecks}
            describeCheck={describeOpenBillCheck}
          />
        </div>
      </Section>

      <section className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-highlight p-5 text-center md:p-6">
        {gauge}
        <Link href={ROUTES.DASHBOARD} className={cn(buttonVariants(), 'h-11 w-full')}>
          Ir para o Início
        </Link>
        <BaseButton type="button" variant="outline" className="h-11 w-full" onClick={onRestart}>
          Novo check-in
        </BaseButton>
      </section>
    </div>
  );
};
