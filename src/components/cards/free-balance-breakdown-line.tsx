import { FN_UTILS_NUMBERS } from '@/lib/number';
import { cn } from '@/lib/utils';
import type { IBreakdownLineProps } from '@/types/components-cards.type';

export const FreeBalanceBreakdownLine = ({ label, value, sign, note }: IBreakdownLineProps) => {
  // Saldo realizado pode vir negativo: inverte o sinal em vez de exibir "+ -R$".
  const shownSign = value < 0 ? (sign === '+' ? '−' : '+') : sign;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          'ml-auto text-right font-medium tabular-nums',
          shownSign === '−' && 'text-expense-strong'
        )}
      >
        {shownSign} {FN_UTILS_NUMBERS.formatCurrency(Math.abs(value))}
      </span>
      {note && <span className="w-full text-xs text-muted-foreground">{note}</span>}
    </li>
  );
};
