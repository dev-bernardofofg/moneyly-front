import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { ICompositionBarProps } from '@/types/components-cards.type';
import { freeBalanceComposition } from './free-balance-breakdown.helpers';

export const FreeBalanceCompositionBar = ({ forecast }: ICompositionBarProps) => {
  const { periodMoney, base, shortfall, segments } = freeBalanceComposition(forecast);
  if (base <= 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {periodMoney > 0
          ? `Do dinheiro disponível até o próximo salário (${FN_UTILS_NUMBERS.formatCurrency(periodMoney)}), veja o que já tem destino:`
          : 'As contas e faturas já passam do dinheiro disponível:'}
      </p>
      {/* A legenda com valores é o rótulo (a cor nunca é a única pista). */}
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        {segments.map((segment) => (
          <span
            key={segment.key}
            className="h-full"
            style={{ width: `${(segment.value / base) * 100}%`, backgroundColor: segment.color }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-label="Destino do dinheiro">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
              aria-hidden
            />
            <span className="text-muted-foreground">{segment.label}</span>
            <span className="font-medium tabular-nums">
              {FN_UTILS_NUMBERS.formatCurrency(segment.value)}
            </span>
          </li>
        ))}
      </ul>
      {shortfall > 0 && (
        <p className="text-sm text-expense-strong">
          Faltam {FN_UTILS_NUMBERS.formatCurrency(shortfall)} para cobrir tudo até o próximo
          salário.
        </p>
      )}
    </div>
  );
};
