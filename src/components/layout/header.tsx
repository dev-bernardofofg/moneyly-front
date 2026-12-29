'use client';

import { Logo } from '@/components/elements/logo';
import { FabSpeedDial } from '@/components/layout/fab-speed-dial';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { PeriodOverdueBanner } from '@/components/layout/period-overdue-banner';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import type { IHeaderProps } from '@/types/components-layout.type';
import { Children } from 'react';

export const Header = ({
  title,
  actions,
  mobileHeaderActions,
  fabActions,
  showPeriod = false,
  periodDisabled = false,
  navigatorSlot,
}: IHeaderProps) => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  // No tablet só cabe uma ação no cabeçalho; com mais, elas viram menu ⋯ e FAB, como no celular.
  let inlineActions = !isMobile;
  if (isTablet && actions && actions.length > 1) inlineActions = false;
  const compact = !inlineActions;

  return (
    <>
      {/* Um só elemento: o layout da página é um grid com a primeira linha para o cabeçalho. */}
      <div className="min-w-0">
        <header className="h-14 min-w-0 overflow-x-auto scrollbar-hide border-b border-border">
          {/* Celular: colunas laterais iguais deixam a logo no centro exato. Desktop: a logo já está na
            barra lateral, então o header volta a ser título à esquerda e ações à direita. */}
          <div className="grid h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3 tablet:flex tablet:justify-between tablet:px-5">
            <div className="flex min-w-0 items-center gap-4 tablet:w-full">
              {!compact && !isTablet && <SidebarTrigger />}
              {/* No celular o centro é da logo; o menu inferior já marca a tela atual. */}
              <h1 className="sr-only font-semibold leading-tight text-foreground tablet:not-sr-only tablet:text-[22px]">
                {title}
              </h1>
              {showPeriod && !isMobile && (
                <div className="min-w-0 max-w-[520px] flex-1">
                  <PeriodNavigatorWrapper disabled={periodDisabled} />
                </div>
              )}
              {navigatorSlot && !isMobile && (
                <div className="min-w-0 max-w-[520px] flex-1">{navigatorSlot}</div>
              )}
            </div>
            {isMobile && <Logo size={28} fullName href animate={false} />}
            <div className="flex w-fit items-center justify-end gap-3 justify-self-end">
              <NotificationBell />
              {compact
                ? Children.map(mobileHeaderActions, (action) => <div>{action}</div>)
                : Children.map(actions, (action) => <div>{action}</div>)}
            </div>
          </div>
        </header>
        {showPeriod && <PeriodOverdueBanner />}
      </div>
      {compact && fabActions && <FabSpeedDial actions={fabActions} />}
    </>
  );
};
