'use client';

import { SidebarProvider } from '@/components/ui/sidebar';
import { BottomNav } from '@/components/layout/bottom-nav';
import { BaseSidebar } from '@/components/layout/base-sidebar';
import { InitialConfigGuard } from '@/components/layout/initial-config-guard';
import { PushProvider } from '@/contexts/push-provider';
import { useIsMobile } from '@/hooks/use-mobile';

export const PrivateLayout = ({ children }: React.PropsWithChildren) => {
  const isMobile = useIsMobile();

  return (
    <InitialConfigGuard>
      <PushProvider>
        <SidebarProvider>
          {!isMobile && <BaseSidebar />}
          {/* Altura fixa: com h-screen no filho, o padding do menu inferior empurrava o fim da tela para trás dele. */}
          <div className="h-dvh flex-1 overflow-hidden pb-[68px] tablet:pb-0">{children}</div>
          <BottomNav />
        </SidebarProvider>
      </PushProvider>
    </InitialConfigGuard>
  );
};

export default PrivateLayout;
