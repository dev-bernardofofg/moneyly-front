import { useGetTransfers } from '@/api/generated/hooks/transfers/transfers';
import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { UpsertAccountForm } from '@/forms/upsert-account.form';
import { UpsertTransferForm } from '@/forms/upsert-transfer.form';
import { useAccounts } from '@/hooks/use-accounts';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IFlowSummaryProps } from '@/types/routes-accounts.type';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import {
  alreadyThereMessage,
  balanceSinceLabel,
  DEFICIT_LABEL,
  EDIT_ACCOUNT_LABEL,
  INCOME_TOTAL_ACCOUNT,
  INCOME_TOTAL_ALL,
  LEVEL_TOTAL_LABEL,
  NEW_TRANSFER_DESCRIPTION,
  NEW_TRANSFER_TITLE,
  NO_MOVEMENT_LABEL,
  NO_TRANSFERS_MESSAGE,
  OUTCOME_TOTAL_ACCOUNT,
  OUTCOME_TOTAL_ALL,
  PATHS_TITLE,
  SURPLUS_LABEL,
  TRANSFER_LABEL,
  transferCountLabel,
  TRANSFERS_ERROR_MESSAGE,
} from './accounts.constant';
import { FLOW_TONE_COLOR, PATH_SEPARATOR } from './money-flow.constant';
import { flowTotals } from './money-flow.helpers';
import { dayMonth, levelTitle } from './money-flow-panel.helpers';
import { SavingsYieldNote } from './savings-yield-note';

export const FlowSummary = ({
  flow,
  graph,
  level,
  onSelect,
  onListTransfers,
}: IFlowSummaryProps) => {
  const { accounts } = useAccounts();
  const transfers = useGetTransfers(
    { periodId: flow.periodId },
    { query: { enabled: level.kind === 'all' } }
  );
  const count = transfers.data?.data.length;

  const hasTwoSides = level.kind === 'all' || level.kind === 'account';
  const totals = flowTotals(flow, level);
  let incomeLabel = INCOME_TOTAL_ALL;
  let outcomeLabel = OUTCOME_TOTAL_ALL;
  if (level.kind === 'account') {
    incomeLabel = INCOME_TOTAL_ACCOUNT;
    outcomeLabel = OUTCOME_TOTAL_ACCOUNT;
  }
  let levelTotal = totals.outcome;
  if (level.kind === 'income') levelTotal = totals.income;

  const difference = totals.income - totals.outcome;
  const moved = totals.income + totals.outcome > 0;
  const Arrow = difference < 0 ? ArrowDown : ArrowUp;

  let account;
  if (level.kind === 'account') {
    account = accounts.find((item) => item.id === level.accountId && item.isActive);
  }
  const canTransfer = level.kind === 'all' || Boolean(account);
  let since: string | null = null;
  if (account?.openingBalanceDate && account.currentBalance != null) {
    since = dayMonth(account.openingBalanceDate);
  }
  const nameOf = (id: string) => graph.nodes.find((node) => node.id === id)!;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-[17px] font-semibold leading-tight">
          {levelTitle(flow, level, accounts)}
        </h2>
        {since && <p className="text-xs text-muted-foreground">{balanceSinceLabel(since)}</p>}
      </div>
      {hasTwoSides ? (
        <div className="space-y-2">
          <dl className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <dt className="text-[13px] text-muted-foreground">{incomeLabel}</dt>
              <dd className="text-lg font-semibold tabular-nums text-income-strong">
                {FN_UTILS_NUMBERS.formatCurrency(totals.income)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[13px] text-muted-foreground">{outcomeLabel}</dt>
              <dd className="text-lg font-semibold tabular-nums text-expense-strong">
                {FN_UTILS_NUMBERS.formatCurrency(totals.outcome)}
              </dd>
            </div>
          </dl>
          {moved ? (
            <p
              className={cn(
                'flex items-center gap-1 text-sm font-medium tabular-nums',
                difference < 0 ? 'text-expense-strong' : 'text-income-strong'
              )}
            >
              <Arrow className="size-4" aria-hidden />
              {/* A seta e a cor não chegam a quem usa leitor de tela. */}
              <span className="sr-only">{difference < 0 ? DEFICIT_LABEL : SURPLUS_LABEL}</span>{' '}
              {FN_UTILS_NUMBERS.formatCurrency(Math.abs(difference))}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{NO_MOVEMENT_LABEL}</p>
          )}
          {level.kind === 'account' && totals.alreadyThere > 0 && (
            <p className="text-xs text-muted-foreground">
              {alreadyThereMessage(FN_UTILS_NUMBERS.formatCurrency(totals.alreadyThere))}
            </p>
          )}
        </div>
      ) : (
        <div>
          <p className="text-[13px] text-muted-foreground">{LEVEL_TOTAL_LABEL}</p>
          <p className="text-2xl font-bold tabular-nums">
            {FN_UTILS_NUMBERS.formatCurrency(levelTotal)}
          </p>
        </div>
      )}
      {account?.type === 'savings' && <SavingsYieldNote account={account} />}
      {graph.links.length > 0 && (
        <div>
          <h3 className="text-[13px] font-medium text-muted-foreground">{PATHS_TITLE}</h3>
          <ul aria-label={PATHS_TITLE} className="lg:max-h-72 lg:overflow-y-auto">
            {graph.links.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-sm transition-colors hover:bg-muted md:min-h-9"
                  onClick={() => onSelect(link.id)}
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: FLOW_TONE_COLOR[nameOf(link.to).tone] }}
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {nameOf(link.from).plainName}
                    {PATH_SEPARATOR}
                    {nameOf(link.to).plainName}
                  </span>{' '}
                  <span className="shrink-0 font-semibold tabular-nums">
                    {FN_UTILS_NUMBERS.formatCurrency(link.amount)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {level.kind === 'all' && (
        <>
          {transfers.isError && count === undefined && (
            <BlockError
              message={TRANSFERS_ERROR_MESSAGE}
              onRetry={() => transfers.refetch()}
              className="py-0"
            />
          )}
          {transfers.isLoading && <Skeleton className="h-9 w-full" />}
          {count === 0 && <p className="text-sm text-muted-foreground">{NO_TRANSFERS_MESSAGE}</p>}
          {count !== undefined && count > 0 && (
            <button
              type="button"
              className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted md:min-h-9"
              onClick={onListTransfers}
            >
              {transferCountLabel(count)}
              <ChevronRight className="size-4" aria-hidden />
            </button>
          )}
        </>
      )}
      {canTransfer && (
        <div className="flex flex-wrap gap-2">
          <BaseDialog
            title={NEW_TRANSFER_TITLE}
            description={NEW_TRANSFER_DESCRIPTION}
            trigger={<BaseButton>{TRANSFER_LABEL}</BaseButton>}
          >
            <UpsertTransferForm fromAccountId={account?.id} />
          </BaseDialog>
          {account && (
            <BaseDialog
              title={EDIT_ACCOUNT_LABEL}
              description={account.name}
              trigger={<BaseButton variant="outline">{EDIT_ACCOUNT_LABEL}</BaseButton>}
            >
              <UpsertAccountForm account={account} />
            </BaseDialog>
          )}
        </div>
      )}
    </div>
  );
};
