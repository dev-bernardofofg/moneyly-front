import type { ShortcutBlockTone } from '@/types/routes-profile.type';

export const VISIBLE_ACCOUNTS = 3;
export const VISIBLE_ACCOUNTS_WITH_MORE = 2;
export const VISIBLE_COMPANIES = 3;
export const OTHER_COMPANIES_KEY = 'others';
export const OTHER_COMPANIES_LABEL = 'Outras';
export const DAY_MONTH_PATTERN = 'dd/MM';

export const SHORTCUT_BLOCK_TONES: Record<ShortcutBlockTone, string> = {
  income: 'bg-income/15 text-income-strong',
  expense: 'bg-expense/15 text-expense-strong',
  highlight: 'border border-border bg-highlight text-primary-strong',
  muted: 'bg-muted',
  empty:
    'items-center justify-center whitespace-normal border border-dashed border-input text-center text-[13px] font-semibold text-primary-strong',
};

// Lado a lado que não cabe quebra em duas linhas: o respiro e a fonte são o que as deixa caber.
export const PAIRED_BLOCK_CLASS = 'pt-0 pb-0.5 tablet:pt-0 tablet:pb-1';
export const PAIRED_AMOUNT_CLASS = 'text-[13px] font-bold tabular-nums xl:text-[16px]';

export const ACCOUNTS_SHORTCUT_TITLE = 'Contas';
export const RECURRING_SHORTCUT_TITLE = 'Recorrentes';
export const OVERTIME_SHORTCUT_TITLE = 'Horas extras';
export const CATEGORIES_SHORTCUT_TITLE = 'Categorias';

export const RETRY_LABEL = 'Tentar de novo';
export const UNAVAILABLE_LABEL = '— indisponível';
export const retryShortcutLabel = (title: string) => `${RETRY_LABEL}: ${title}`;
export const loadingShortcutLabel = (title: string) => `Carregando ${title}`;

export const ADD_ACCOUNT_LABEL = '+ Cadastrar conta';
export const UNTIL_PREFIX = 'até';
export const LATE_ACCOUNT_SPOKEN = 'atrasada';
export const hiddenOnTimeLabel = (count: number) => `+${count} em dia`;
export const hiddenAccountsLabel = (count: number) => `+${count} contas`;

export const ADD_RECURRING_LABEL = '+ Cadastrar a primeira';
export const RECURRING_INCOME_LABEL = 'entram';
export const RECURRING_EXPENSE_LABEL = 'saem';
export const activeRecurringLabel = (count: number) => `${count} ativas`;
export const nextRecurringLabel = (title: string, day: string) => `Próxima: ${title} em ${day}`;

export const ADD_OVERTIME_LABEL = '+ Registrar hora extra';
export const SO_FAR_LABEL = 'até agora';
export const thanMonthLabel = (month: string) => ` que ${month}.`;

export const ADD_CATEGORY_LABEL = '+ Criar a sua';
export const OWN_CATEGORIES_LABEL = 'suas';
export const APP_CATEGORIES_LABEL = 'do app';
