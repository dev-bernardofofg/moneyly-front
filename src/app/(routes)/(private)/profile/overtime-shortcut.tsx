'use client';

import { useGetOvertimeSummary } from '@/api/generated/hooks/overtime/overtime';
import { DeltaPill } from '@/components/cards/delta-pill';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';
import { useState } from 'react';
import { currentMonthYear, shiftMonth } from '../overtime/overtime-month-navigator.helpers';
import {
  ADD_OVERTIME_LABEL,
  OVERTIME_SHORTCUT_TITLE,
  PAIRED_AMOUNT_CLASS,
  PAIRED_BLOCK_CLASS,
  SO_FAR_LABEL,
  thanMonthLabel,
  VISIBLE_COMPANIES,
} from './profile.constant';
import {
  compactMoney,
  monthName,
  overtimeBlocks,
  overtimeDelta,
  shortcutState,
  toShortcutQuery,
} from './profile.helpers';
import { ShortcutBlock } from './shortcut-block';
import { ShortcutTile } from './shortcut-tile';

export const OvertimeShortcut = () => {
  const [month] = useState(currentMonthYear);
  const previousMonth = shiftMonth(month, -1);
  const current = useGetOvertimeSummary(month);
  const previous = useGetOvertimeSummary(previousMonth);

  let blocks = overtimeBlocks([]);
  if (current.data) blocks = overtimeBlocks(current.data.data.byCompany);
  let delta = null;
  if (current.data && previous.data) {
    delta = overtimeDelta(current.data.data.totalAmount, previous.data.data.totalAmount);
  }
  // Três blocos lado a lado não cabem na largura do painel: viram linhas.
  const stacked = blocks.length === VISIBLE_COMPANIES;

  return (
    <ShortcutTile
      title={OVERTIME_SHORTCUT_TITLE}
      href={ROUTES.OVERTIME}
      Icon={Clock}
      state={shortcutState(toShortcutQuery(current))}
      onRetry={() => {
        void current.refetch();
        void previous.refetch();
      }}
    >
      <div className={cn('flex min-h-0 flex-1 gap-1', stacked ? 'flex-col' : 'flex-wrap')}>
        {blocks.length === 0 && <ShortcutBlock tone="empty">{ADD_OVERTIME_LABEL}</ShortcutBlock>}
        {blocks.map((block, position) => (
          <ShortcutBlock
            key={block.key}
            tone={position === 0 ? 'highlight' : 'muted'}
            // Em linhas, pesar pelo valor esmagaria as empresas menores até sumirem.
            weight={stacked ? 1 : block.amount}
            className={
              stacked
                ? 'min-h-min min-w-0 flex-row items-center justify-between gap-1 py-0 tablet:py-0'
                : PAIRED_BLOCK_CLASS
            }
          >
            {/* w-0 + min-w-full: o nome não alarga o bloco, só o valor. */}
            <span className={cn('truncate', stacked ? 'min-w-0 flex-1' : 'w-0 min-w-full')}>
              {block.name}
            </span>
            <b
              className={cn(
                'font-bold tabular-nums',
                !stacked && PAIRED_AMOUNT_CLASS,
                !stacked && 'min-w-[52px] tablet:min-w-12'
              )}
            >
              {compactMoney(block.amount)}
            </b>
          </ShortcutBlock>
        ))}
      </div>
      <div className="flex items-center justify-between gap-1 whitespace-nowrap text-xs">
        <p className="min-w-0 truncate text-muted-foreground">
          {monthName(month, 'MMMM')}{' '}
          <span className="max-tablet:sr-only lg:max-[1366px]:sr-only">{SO_FAR_LABEL}</span>
        </p>
        {delta && (
          <>
            {/* Em painel estreito só a porcentagem: o mês anterior não cabe no rodapé. */}
            <span className="shrink-0 tablet:hidden lg:max-[1366px]:inline">
              <DeltaPill pill={delta} />
            </span>
            <span className="hidden shrink-0 tablet:inline lg:max-[1366px]:hidden">
              <DeltaPill
                pill={{
                  direction: delta.direction,
                  tone: delta.tone,
                  text: `${delta.text}${thanMonthLabel(monthName(previousMonth, 'MMM'))}`,
                }}
              />
            </span>
          </>
        )}
      </div>
    </ShortcutTile>
  );
};
