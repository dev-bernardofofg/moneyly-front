import { Badge } from '@/components/ui/badge';
import type { IDeltaPillProps } from '@/types/components-cards.type';
import { DELTA_ARROWS, DELTA_VARIANTS } from './delta-pill.constant';

export const DeltaPill = ({ pill }: IDeltaPillProps) => {
  const arrow = DELTA_ARROWS[pill.direction];

  return (
    // O Badge é nowrap: a diferença em reais passa da largura da coluna estreita.
    <Badge
      variant={DELTA_VARIANTS[pill.tone]}
      className="max-w-full shrink whitespace-normal text-center tabular-nums"
    >
      <span aria-hidden="true">{arrow.symbol}</span>
      <span className="sr-only">{arrow.label}</span>
      {pill.text}
    </Badge>
  );
};
