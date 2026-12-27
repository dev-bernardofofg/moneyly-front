import type { Account } from '@/api/generated/types/Account';
import { FN_UTILS_DATE } from '@/lib/date';
import { differenceInCalendarDays, parseISO } from 'date-fns';

// Compara dias do calendário em São Paulo, não instantes: 23h de ontem ainda é "1 dia".
const daysSince = (value: string, today: string) => {
  const since = parseISO(FN_UTILS_DATE.businessDay(value));
  return Math.max(0, differenceInCalendarDays(parseISO(today), since));
};

export const describeAccount = (account: Account, today: string) => {
  if (!account.dataThrough) return `${account.name} sem dados`;
  if (account.freshness === 'fresh') return `${account.name} em dia`;

  const days = daysSince(account.dataThrough, today);
  return `${account.name} há ${days} ${days === 1 ? 'dia' : 'dias'}`;
};

const shortDay = (value: string) => FN_UTILS_DATE.formatInBusinessTZ(value, 'dd/MM');

// Fatura não tem período escolhido: o vencimento é o que identifica qual foi enviada.
export const describeLastImport = (account: Account): string | null => {
  const { lastImportFrom, lastImportThrough, lastImportDueDate } = account;
  if (!lastImportThrough) return null;
  if (lastImportDueDate) return `última fatura: venc. ${shortDay(lastImportDueDate)}`;

  const end = shortDay(lastImportThrough);
  return lastImportFrom
    ? `último extrato: ${shortDay(lastImportFrom)} a ${end}`
    : `último extrato: até ${end}`;
};

export const describeFreshness = (accounts: Account[], today: string): string => {
  // Caixinha não tem extrato: nunca ficaria em dia.
  const active = accounts.filter((account) => account.isActive && account.type !== 'savings');
  if (active.length === 0) return 'Nenhuma conta ativa';

  // A data mais antiga é a que limita o que o Saldo Livre sabe.
  const oldest = active
    .map((account) => account.dataThrough)
    .filter((value): value is string => value != null)
    .sort()[0];

  const head = oldest
    ? `Dados até ${FN_UTILS_DATE.formatInBusinessTZ(oldest, 'dd/MM')}`
    : 'Nenhum dado importado ainda';

  // Só o que exige ação: conta em dia já está dita em "Dados até".
  const behind = active.filter((account) => !account.dataThrough || account.freshness !== 'fresh');
  return [head, ...behind.map((account) => describeAccount(account, today))].join(' · ');
};
