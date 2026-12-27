import { ROUTES } from '@/lib/routes';
import {
  ArrowRightLeft,
  CalendarCheck,
  Clock,
  CreditCard,
  Home,
  Lightbulb,
  RefreshCcw,
  TableProperties,
  User,
  WalletCards,
} from 'lucide-react';
import type { INavGroup, INavItem } from '@/types/components-layout.type';

const HOME: INavItem = { href: ROUTES.DASHBOARD, icon: Home, label: 'Início' };
const INSIGHTS: INavItem = { href: ROUTES.INSIGHTS, icon: Lightbulb, label: 'Gastos' };
const CARD_BILLS: INavItem = { href: ROUTES.CARD_BILLS, icon: CreditCard, label: 'Faturas' };
const CHECK_IN: INavItem = { href: ROUTES.CHECK_IN, icon: CalendarCheck, label: 'Check-in' };
const TRANSACTIONS: INavItem = {
  href: ROUTES.TRANSACTIONS,
  icon: ArrowRightLeft,
  label: 'Transações',
};
const RECURRING: INavItem = {
  href: ROUTES.RECURRING_TRANSACTIONS,
  icon: RefreshCcw,
  label: 'Recorrentes',
};
const OVERTIME: INavItem = { href: ROUTES.OVERTIME, icon: Clock, label: 'Horas extras' };
const ACCOUNTS: INavItem = { href: ROUTES.ACCOUNTS, icon: WalletCards, label: 'Contas e cartões' };
const CATEGORIES: INavItem = {
  href: ROUTES.CATEGORIES,
  icon: TableProperties,
  label: 'Categorias',
};

export const PROFILE_NAV_ITEM: INavItem = { href: ROUTES.PROFILE, icon: User, label: 'Perfil' };

// Sidebar desktop e trilho do tablet: três grupos por intenção (D9).
export const NAV_GROUPS: INavGroup[] = [
  { label: 'Visão geral', items: [HOME, INSIGHTS, CARD_BILLS] },
  { label: 'Movimentação', items: [CHECK_IN, TRANSACTIONS, RECURRING, OVERTIME] },
  { label: 'Cadastros', items: [ACCOUNTS, CATEGORIES] },
];

// Barra inferior do celular: prioriza o ritual do dia a dia (D9).
export const BOTTOM_NAV_ITEMS: INavItem[] = [HOME, CHECK_IN, TRANSACTIONS, OVERTIME];

export const MORE_NAV_ITEMS: INavItem[] = [
  INSIGHTS,
  CARD_BILLS,
  RECURRING,
  ACCOUNTS,
  CATEGORIES,
  PROFILE_NAV_ITEM,
];
