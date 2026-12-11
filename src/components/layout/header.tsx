'use client';

import { FabSpeedDial } from '@/components/layout/fab-speed-dial';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import type { HeaderProps } from '@/types/components-layout.type';

export const Header = ({
  title,
  actions,
  mobileHeaderActions,
  fabActions,
  showPeriod = false,
}: HeaderProps) => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  // No tablet só cabe uma ação no cabeçalho; com mais, elas viram menu ⋯ e FAB, como no celular.
  let inlineActions = !isMobile;
  if (isTablet && actions && actions.length > 1) inlineActions = false;
  const compact = !inlineActions;

  return (
    <>
      <header className="h-14 min-w-0 overflow-x-auto scrollbar-hide tablet:h-[68px] border-b border-border bg-background">
        <div className="flex h-full items-center justify-between gap-3 px-4 tablet:px-7">
          {!compact && !isTablet && <SidebarTrigger />}
          <div className="flex w-full items-center gap-4">
            <h1 className="base:text-base tablet:text-[22px] font-semibold leading-tight text-foreground">
              {title}
            </h1>
            {showPeriod && !isMobile && (
              <div className="min-w-0 max-w-[420px] flex-1">
                <PeriodNavigatorWrapper />
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 w-fit">
            <NotificationBell />
            {compact
              ? mobileHeaderActions?.map((action, i) => <div key={i}>{action}</div>)
              : actions?.map((action, i) => <div key={i}>{action}</div>)}
          </div>
        </div>
      </header>
      {compact && fabActions && <FabSpeedDial actions={fabActions} />}
    </>
  );
};
