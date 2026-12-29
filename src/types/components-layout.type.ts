import type { IconType } from '@/types/lib.type';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface ISidebarItemProps {
  href: string;
  title: string;
  Icon: IconType;
  rail?: boolean;
}

export interface IFabBaseAction {
  icon: LucideIcon;
  label: string;
}

export interface IFabDialogAction extends IFabBaseAction {
  dialogTitle: string;
  dialogDescription?: string;
  children: ReactNode;
}

export interface IFabLinkAction extends IFabBaseAction {
  href: string;
}

export type FabAction = IFabDialogAction | IFabLinkAction;

export interface IHeaderProps {
  title: string;
  actions?: React.ReactNode[];
  mobileHeaderActions?: React.ReactNode[];
  fabActions?: FabAction[];
  showPeriod?: boolean;
  periodDisabled?: boolean;
  // Navegador próprio da tela, no lugar do de período; no celular é o corpo que o mostra.
  navigatorSlot?: ReactNode;
}

export interface IInitialConfigGuardProps {
  children: React.ReactNode;
}

export interface IMobileActionsMenuProps {
  actions: ReactNode;
}

export interface INavItem {
  href: string;
  icon: IconType;
  label: string;
}

export interface IInstallPWAButtonProps {
  rail?: boolean;
  row?: boolean;
  onInstallEnd?: () => void;
}

export interface INavGroup {
  label: string;
  items: INavItem[];
}

export interface ISidebarGroupCustomProps {
  children: React.ReactNode;
  label: string;
  rail?: boolean;
}

export interface IFabSpeedDialProps {
  actions: FabAction[];
}

// Header trocado nos testes de página: só o título importa.
export interface IHeaderTitleMockProps {
  title: string;
}
