import type { IBarXInput } from '@/types/components-charts.type';
import { BAR_GAP_PX, MIN_BAR_HEIGHT_PX } from './bar-chart.constant';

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
}: IBarXInput): number => {
  if (isStacked || !siblingsAreZero || count <= 1) return x;
  return x + (count / 2 - barIndex - 0.5) * (width + groupBarGap);
};

// O vão de 3px separa segmentos empilhados, mas some com barras finas: valor pequeno não pode virar zero.
export const barHeightOf = (height: number): number => {
  if (height <= 0) return 0;
  return Math.max(MIN_BAR_HEIGHT_PX, height - BAR_GAP_PX);
};
