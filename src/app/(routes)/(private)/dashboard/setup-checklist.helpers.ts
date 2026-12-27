import type { Account } from '@/api/generated/types/Account';
import type { RecurringTransaction } from '@/api/generated/types/RecurringTransaction';
import { pickSalaryRecurrence } from '@/forms/upsert-transaction.form.helpers';
import { ROUTES } from '@/lib/routes';
import type { ISetupStep } from '@/types/routes-dashboard.type';

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Configurações que as features de contas e cartões precisam para dar resultado. */
export const pendingSetupSteps = (
  accounts: Account[],
  recurrences: RecurringTransaction[]
): ISetupStep[] => {
  const checking = accounts.filter((account) => account.type === 'checking');
  const cards = accounts.filter((account) => account.type === 'credit_card');
  const withoutBalance = checking.filter((account) => !account.openingBalanceDate);
  const withoutLimit = cards.filter((account) => !account.creditLimit);
  // Sem cartão não há o que escolher; com cartão, despesa recorrente na conta padrão pode ser dele.
  const unassigned = cards.length
    ? recurrences.filter((rec) => rec.isActive && rec.type === 'expense' && !rec.accountId)
    : [];

  // Mesma regra do back: só entrada mensal ativa vira salário e alimenta o Saldo Livre.
  const hasSalary = pickSalaryRecurrence(recurrences) !== undefined;

  const steps: ISetupStep[] = [];
  if (!hasSalary) {
    steps.push({
      key: 'salary',
      text: 'Cadastre seu salário como recorrência de entrada no dia em que ele cai',
      href: ROUTES.RECURRING_TRANSACTIONS,
    });
  }
  if (withoutBalance.length) {
    steps.push({
      key: 'opening-balance',
      text: `Informe o saldo inicial de ${withoutBalance.length} ${plural(withoutBalance.length, 'conta', 'contas')} para ver o saldo de cada uma`,
      href: ROUTES.ACCOUNTS,
    });
  }
  if (cards.length === 0) {
    steps.push({
      key: 'card',
      text: 'Cadastre seu cartão para acompanhar faturas e limite',
      href: ROUTES.ACCOUNTS,
    });
  }
  if (withoutLimit.length) {
    steps.push({
      key: 'credit-limit',
      text: `Informe o limite de ${withoutLimit.length} ${plural(withoutLimit.length, 'cartão', 'cartões')} para ver quanto ainda está disponível`,
      href: ROUTES.ACCOUNTS,
    });
  }
  if (unassigned.length) {
    steps.push({
      key: 'recurring-card',
      text: `Revise ${unassigned.length} ${plural(unassigned.length, 'recorrência', 'recorrências')} na conta padrão: as cobradas no cartão contam na fatura`,
      href: ROUTES.RECURRING_TRANSACTIONS,
    });
  }
  return steps;
};
