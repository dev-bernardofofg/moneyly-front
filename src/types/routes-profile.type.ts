import type { RecurringTransaction } from '@/api/generated/types/RecurringTransaction';
import type { PwaInstallState } from '@/types/contexts.type';
import type { PushAction, PushStatus } from '@/types/hooks.type';
import type { LucideIcon } from 'lucide-react';

export type ShortcutState = 'loading' | 'error' | 'ready';

export type ShortcutBlockTone = 'income' | 'expense' | 'highlight' | 'muted' | 'empty';

export interface IShortcutQuery {
  hasData: boolean;
  isError: boolean;
  isUnanswered: boolean;
}

export interface IShortcutSource {
  data: unknown;
  isError: boolean;
  isPending: boolean;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}

export interface IAccountShortcutRow {
  id: string;
  name: string;
  day: string | null;
  late: boolean;
}

export interface IAccountShortcut {
  rows: IAccountShortcutRow[];
  hidden: number;
  hiddenLate: boolean;
}

export interface IRecurringNext {
  title: string;
  day: string;
}

export interface IRecurringShortcut {
  count: number;
  income: number | null;
  expense: number | null;
  next: IRecurringNext | null;
}

export interface IRecurringShortcutInput {
  items: RecurringTransaction[];
  total: number;
  hasMore: boolean;
}

export interface IOvertimeBlock {
  key: string;
  name: string;
  amount: number;
}

export interface ICategoryCounts {
  own: number;
  app: number;
}

export interface IShortcutTileProps {
  title: string;
  href: string;
  Icon: LucideIcon;
  state: ShortcutState;
  onRetry: () => void;
  children: React.ReactNode;
}

export interface IShortcutBlockProps {
  tone: ShortcutBlockTone;
  weight?: number;
  className?: string;
  children: React.ReactNode;
}

export interface IPushViewInput {
  status: PushStatus;
  isConfigured: boolean;
  isEnabled: boolean;
  isSyncing: boolean;
  pending: PushAction | null;
  installState: PwaInstallState;
}

export interface IPushView {
  text: string;
  hint: string;
  tone: 'good' | 'bad' | 'neutral';
  checked: boolean;
  disabled: boolean;
  busy: boolean;
}

export type SessionAction = 'current' | 'all';
