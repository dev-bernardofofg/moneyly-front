import type { IconType } from '@/types/lib.type';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface AuthGuardProps {
  children: React.ReactNode;
}

export interface SidebarItemProps {
  href: string;
  title: string;
  Icon: IconType;
  rail?: boolean;
}

export interface FabBaseAction {
  icon: LucideIcon;
  label: string;
}

export interface FabDialogAction extends FabBaseAction {
  dialogTitle: string;
  dialogDescription?: string;
  children: ReactNode;
}

export interface FabLinkAction extends FabBaseAction {
  href: string;
}

export type FabAction = FabDialogAction | FabLinkAction;

export interface HeaderProps {
  title: string;
  actions?: React.ReactNode[];
  mobileHeaderActions?: React.ReactNode[];
  fabActions?: FabAction[];
  showPeriod?: boolean;
}

export interface InitialConfigGuardProps {
  children: React.ReactNode;
}

export interface MobileActionsMenuProps {
  actions: ReactNode;
}

export interface NavItem {
  href: string;
  icon: IconType;
  label: string;
}

export interface InstallPWAButtonProps {
  rail?: boolean;
  row?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface SidebarGroupCustomProps {
  children: React.ReactNode;
  label: string;
  rail?: boolean;
}

export interface FabSpeedDialProps {
  actions: FabAction[];
}
