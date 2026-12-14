import type { BarXInput } from '@/types/components-charts.type';

// Lado a lado, a barra sozinha no grupo (irmãs zeradas) vai para o centro dele. Empilhada não:
// todas as séries já dividem o mesmo x, e centralizar jogaria a barra para fora do seu mês.
export const barXOf = ({
  x,
  width,
  groupBarGap,
  barIndex,
  count,
  siblingsAreZero,
  isStacked,
}: BarXInput): number => {
  if (isStacked || !siblingsAreZero || count <= 1) return x;
  return x + (count / 2 - barIndex - 0.5) * (width + groupBarGap);
};
