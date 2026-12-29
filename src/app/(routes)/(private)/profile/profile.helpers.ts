import type { Account } from '@/api/generated/types/Account';
import type { Category } from '@/api/generated/types/Category';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import type { RecurringTransaction } from '@/api/generated/types/RecurringTransaction';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ptBR } from 'date-fns/locale';
import type { IDeltaPill } from '@/types/components-cards.type';
import type { IMonthYear } from '@/types/routes-overtime.type';
import type {
  IAccountShortcut,
  ICategoryCounts,
  IOvertimeBlock,
  IPushView,
  IPushViewInput,
  IRecurringNext,
  IRecurringShortcut,
  IRecurringShortcutInput,
  IShortcutQuery,
  IShortcutSource,
  ShortcutState,
} from '@/types/routes-profile.type';
import { NO_DATA_LABEL } from '../accounts/accounts.constant';
import { accountBadge } from '../accounts/accounts.helpers';
import { isGlobalCategory } from '../categories/category.utils';
import { monthlyEquivalent } from '../recurring-transactions/recurring-transaction.utils';
import {
  ALWAYS_LABEL,
  DARK_THEME,
  DARK_WORD,
  DAY_MONTH_PATTERN,
  FOLLOWS_SYSTEM_LABEL,
  LIGHT_WORD,
  OTHER_COMPANIES_KEY,
  OTHER_COMPANIES_LABEL,
  PUSH_CHECKING_LABEL,
  PUSH_DENIED_HINT,
  PUSH_DENIED_LABEL,
  PUSH_DISABLING_LABEL,
  PUSH_ENABLING_LABEL,
  PUSH_HINT,
  PUSH_IOS_HINT,
  PUSH_IOS_LABEL,
  PUSH_OFF_LABEL,
  PUSH_ON_LABEL,
  PUSH_UNAVAILABLE_HINT,
  PUSH_UNAVAILABLE_LABEL,
  VISIBLE_ACCOUNTS,
  VISIBLE_ACCOUNTS_WITH_MORE,
  VISIBLE_COMPANIES,
} from './profile.constant';

export const toShortcutQuery = (source: IShortcutSource): IShortcutQuery => ({
  hasData: source.data !== undefined,
  isError: source.isError,
  // Offline o request fica pausado: sem erro e sem resposta.
  isUnanswered: source.fetchStatus === 'paused' && source.isPending,
});

export const shortcutState = ({
  hasData,
  isError,
  isUnanswered,
}: IShortcutQuery): ShortcutState => {
  if (hasData) return 'ready';
  if (isError || isUnanswered) return 'error';
  return 'loading';
};

export const compactMoney = (cents: number): string => `R$ ${FN_UTILS_NUMBERS.shortAmount(cents)}`;

const toAccountRow = (account: Account) => {
  const badge = accountBadge(account);
  let dataDay = '';
  let day: string | null = null;
  if (account.dataThrough && badge?.text !== NO_DATA_LABEL) {
    dataDay = FN_UTILS_DATE.businessDay(account.dataThrough);
    day = FN_UTILS_DATE.formatInBusinessTZ(account.dataThrough, DAY_MONTH_PATTERN);
  }
  return { id: account.id, name: account.name, day, late: badge?.late === true, dataDay };
};

export const accountShortcut = (accounts: Account[]): IAccountShortcut => {
  const sorted = accounts
    .filter((account) => account.isActive && account.type !== 'savings')
    .map(toAccountRow)
    // Sem data é "" e vem antes de qualquer yyyy-MM-dd.
    .sort(
      (a, b) =>
        Number(b.late) - Number(a.late) ||
        a.dataDay.localeCompare(b.dataDay) ||
        a.name.localeCompare(b.name, 'pt-BR')
    )
    .map(({ id, name, day, late }) => ({ id, name, day, late }));

  if (sorted.length <= VISIBLE_ACCOUNTS) return { rows: sorted, hidden: 0, hiddenLate: false };

  const hidden = sorted.slice(VISIBLE_ACCOUNTS_WITH_MORE);
  return {
    rows: sorted.slice(0, VISIBLE_ACCOUNTS_WITH_MORE),
    hidden: hidden.length,
    hiddenLate: hidden.some((row) => row.late),
  };
};

const monthlyTotal = (items: RecurringTransaction[], type: RecurringTransaction['type']) =>
  items
    .filter((item) => item.type === type)
    .reduce((total, item) => total + monthlyEquivalent(item.amount, item.frequency), 0);

const nextRecurring = (items: RecurringTransaction[]): IRecurringNext | null => {
  const [first] = [...items].sort((a, b) => a.nextExecution.localeCompare(b.nextExecution));
  if (!first) return null;
  const day = FN_UTILS_DATE.formatInBusinessTZ(first.nextExecution, DAY_MONTH_PATTERN);
  return { title: first.title, day };
};

export const recurringShortcut = (input: IRecurringShortcutInput): IRecurringShortcut => {
  const active = input.items.filter((item) => item.isActive);
  const next = nextRecurring(active);
  // Com outra página a soma sairia parcial: só a contagem, que vem inteira da paginação.
  if (input.hasMore) return { count: input.total, income: null, expense: null, next };

  return {
    count: active.length,
    income: monthlyTotal(active, 'income'),
    expense: monthlyTotal(active, 'expense'),
    next,
  };
};

export const overtimeBlocks = (byCompany: OvertimeSummary['byCompany']): IOvertimeBlock[] => {
  const blocks = byCompany
    .map(({ companyId, companyName, amount }) => ({ key: companyId, name: companyName, amount }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'pt-BR'));
  if (blocks.length <= VISIBLE_COMPANIES) return blocks;

  const shown = blocks.slice(0, VISIBLE_COMPANIES - 1);
  const amount = blocks.slice(VISIBLE_COMPANIES - 1).reduce((sum, item) => sum + item.amount, 0);
  return [...shown, { key: OTHER_COMPANIES_KEY, name: OTHER_COMPANIES_LABEL, amount }];
};

// formatDay não aceita idioma e sairia em inglês.
export const monthName = ({ month, year }: IMonthYear, pattern: string): string => {
  const day = `${year}-${String(month).padStart(2, '0')}-01`;
  const start = FN_UTILS_DATE.startOfBusinessDayISO(day);
  return FN_UTILS_DATE.formatInBusinessTZ(start, pattern, ptBR);
};

export const overtimeDelta = (current: number, previous: number): IDeltaPill | null => {
  // Mês em andamento abaixo do anterior inteiro seria sempre vermelho, sem dizer nada.
  if (previous <= 0 || current <= previous) return null;
  return describeFlowDelta(((current - previous) / previous) * 100, 'income');
};

export const categoryCounts = (categories: Category[]): ICategoryCounts => {
  const app = categories.filter(isGlobalCategory).length;
  return { own: categories.length - app, app };
};

export const describeTheme = (theme: string, resolvedTheme: string): string => {
  let word = LIGHT_WORD;
  if (resolvedTheme === DARK_THEME) word = DARK_WORD;
  if (theme === 'system') return `${FOLLOWS_SYSTEM_LABEL} ${word}`;
  return `${ALWAYS_LABEL} ${word}`;
};

export const describePush = ({
  status,
  isConfigured,
  isEnabled,
  isSyncing,
  pending,
  installState,
}: IPushViewInput): IPushView => {
  const off: IPushView = {
    text: PUSH_OFF_LABEL,
    hint: PUSH_HINT,
    tone: 'neutral',
    checked: false,
    disabled: false,
    busy: false,
  };
  const blocked: IPushView = { ...off, disabled: true };

  if (installState === 'ios') return { ...blocked, text: PUSH_IOS_LABEL, hint: PUSH_IOS_HINT };
  if (!isConfigured || status === 'unavailable') {
    return { ...blocked, text: PUSH_UNAVAILABLE_LABEL, hint: PUSH_UNAVAILABLE_HINT };
  }
  if (status === 'checking' || isSyncing) return { ...blocked, text: PUSH_CHECKING_LABEL };
  if (pending) {
    let text = PUSH_ENABLING_LABEL;
    if (pending === 'disable') text = PUSH_DISABLING_LABEL;
    // isEnabled muda antes de a ação terminar: a chave fica onde estava.
    return { ...blocked, text, checked: pending === 'disable', busy: true };
  }
  if (status === 'denied') {
    return { ...blocked, text: PUSH_DENIED_LABEL, hint: PUSH_DENIED_HINT, tone: 'bad' };
  }
  if (isEnabled) return { ...off, text: PUSH_ON_LABEL, tone: 'good', checked: true };
  return off;
};
