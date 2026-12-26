import type { CardBills } from '@/api/generated/types/CardBills';
import { FN_UTILS_DATE } from '@/lib/date';
import type {
  BillItem,
  BillsBySalary,
  DashboardBill,
  DashboardBillLimit,
} from '@/types/routes-dashboard.type';
import {
  BILL_DAY_PATTERN,
  CARD_BILLS_HEADING,
  DUE_DATE_PATTERN,
  LIMIT_ALERT_RATIO,
  MAX_BILL_CATEGORIES,
  OTHER_LABEL,
  UNDETAILED_LABEL,
} from './card-bills.constant';

// `dueDay` já é o dia em São Paulo (yyyy-MM-dd).
export const describePaidBill = (name: string, dueDay: string): string =>
  `${name}, vencimento ${FN_UTILS_DATE.formatDay(dueDay, DUE_DATE_PATTERN)}`;

export const billItems = (bill: DashboardBill): BillItem[] => {
  const ranked = [...bill.categories].sort((a, b) => b.amount - a.amount);
  const items: BillItem[] = ranked.slice(0, MAX_BILL_CATEGORIES).map((category) => ({
    key: category.categoryId,
    name: category.name,
    amount: category.amount,
  }));

  const other = ranked
    .slice(MAX_BILL_CATEGORIES)
    .reduce((total, category) => total + category.amount, 0);
  if (other > 0) items.push({ key: 'other', name: OTHER_LABEL, amount: other });

  const detailed = ranked.reduce((total, category) => total + category.amount, 0);
  const undetailed = bill.total - detailed;
  if (undetailed > 0) {
    items.push({ key: 'undetailed', name: UNDETAILED_LABEL, amount: undetailed });
  }
  return items;
};

// Um período longo tem duas faturas do mesmo cartão.
export const billKey = (bill: DashboardBill): string => `${bill.accountId}:${bill.dueDate}`;

const businessDay = (value: string) => FN_UTILS_DATE.formatInBusinessTZ(value, BILL_DAY_PATTERN);

// Sem vencimento no período, vai para o fim.
const byDueDate = (a: DashboardBill, b: DashboardBill) => {
  if (!a.dueDate && !b.dueDate) return a.dueDay - b.dueDay;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return businessDay(a.dueDate).localeCompare(businessDay(b.dueDate));
};

// Mesmo corte do Saldo Livre no back: quem vence no dia do salário já fica para depois dele.
export const splitBillsBySalary = (
  bills: DashboardBill[],
  salaryDate: string | null
): BillsBySalary => {
  const sorted = [...bills].sort(byDueDate);
  if (!salaryDate) return { before: sorted, after: [] };

  const salaryDay = businessDay(salaryDate);
  const isBefore = (bill: DashboardBill) =>
    bill.dueDate != null && businessDay(bill.dueDate) < salaryDay;
  return {
    before: sorted.filter(isBefore),
    after: sorted.filter((bill) => !isBefore(bill)),
  };
};

// API antiga não manda `mode`: vale o texto de período, que é o que ela devolve.
export const billsHeading = (mode: CardBills['mode'] | undefined) => {
  if (mode === 'open') return CARD_BILLS_HEADING.open;
  return CARD_BILLS_HEADING.period;
};

export const describeDue = (bill: DashboardBill): string => {
  if (!bill.dueDate) return `dia ${bill.dueDay}`;
  return FN_UTILS_DATE.formatInBusinessTZ(bill.dueDate, DUE_DATE_PATTERN);
};

export const isLimitAlmostUsed = (limit: DashboardBillLimit): boolean =>
  limit.used >= limit.total * LIMIT_ALERT_RATIO;
