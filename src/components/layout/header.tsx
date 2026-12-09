'use client';

import { FabSpeedDial } from '@/components/layout/fab-speed-dial';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import type { HeaderProps } from '@/types/components-layout.type';

export const Header = ({ title, actions, mobileHeaderActions, fabActions }: HeaderProps) => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  // Até 996 px as ações não cabem no cabeçalho: menu ⋯ e FAB, como no celular.
  const compact = isMobile || isTablet;

  return (
    <>
      <header className="h-14 min-w-0 overflow-x-auto scrollbar-hide tablet:h-16 border-b border-border bg-background">
        <div className="flex items-center justify-between gap-3 px-4 h-full">
          {!compact && <SidebarTrigger />}
          <div className="flex items-center gap-3 w-full">
            <h1 className="base:text-base tablet:text-[22px] font-semibold leading-tight text-foreground">
              {title}
            </h1>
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
