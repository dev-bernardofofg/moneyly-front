import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { ROUTES } from '@/lib/routes';
import type { FreeBalanceStat } from '@/types/components-cards.type';
import { differenceInCalendarDays } from 'date-fns';

export const daysUntilNextPayment = (until: string, today: Date) =>
  differenceInCalendarDays(
    FN_UTILS_DATE.toBusinessZoned(until),
    FN_UTILS_DATE.toBusinessZoned(today)
  );

export const describePerDay = (total: number, days: number): number | null => {
  if (total <= 0 || days < 1) return null;
  return total / days;
};

export const buildFreeBalanceStats = (
  freeBalance: ForecastResponse['freeBalance'],
  today: Date
): FreeBalanceStat[] => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const until = FN_UTILS_DATE.formatInBusinessTZ(freeBalance.until, 'dd/MM');
  const stats: FreeBalanceStat[] = [];

  const perDay = describePerDay(freeBalance.total, daysUntilNextPayment(freeBalance.until, today));
  if (perDay) {
    stats.push({
      key: 'per-day',
      label: 'Por dia',
      value: `≈ ${money(perDay)}`,
      caption: 'média até o salário',
      action: null,
    });
  }

  const { nextPayment } = freeBalance;
  if (nextPayment) {
    stats.push({
      key: 'next-payment',
      label: 'Próximo pagamento',
      value: money(nextPayment.total),
      caption: `salário ${money(nextPayment.salary)} + horas ${money(nextPayment.overtime)}`,
      action: null,
    });
  } else {
    // Sem salário cadastrado não há janela confiável: é o que puxa a confiança para baixo.
    stats.push({
      key: 'next-payment',
      label: 'Próximo pagamento',
      value: null,
      caption: 'deixa a previsão mais confiável',
      action: { label: 'Cadastrar salário', href: ROUTES.RECURRING_TRANSACTIONS },
    });
  }

  stats.push({
    key: 'bills-after',
    label: `Faturas depois de ${until}`,
    value: money(freeBalance.committedAfter),
    caption: 'já gastas no cartão',
    action: null,
  });

  return stats;
};

export const describeDaysLeft = (until: string, today: Date): string | null => {
  const days = daysUntilNextPayment(until, today);
  if (days < 1) return null;
  return days === 1 ? 'falta 1 dia' : `faltam ${days} dias`;
};
