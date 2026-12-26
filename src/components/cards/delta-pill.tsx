import { Badge } from '@/components/ui/badge';
import type { IDeltaPillProps } from '@/types/components-cards.type';
import { DELTA_ARROWS, DELTA_VARIANTS } from './delta-pill.constant';

export const DeltaPill = ({ pill }: IDeltaPillProps) => {
  const arrow = DELTA_ARROWS[pill.direction];

  return (
    <Badge variant={DELTA_VARIANTS[pill.tone]} className="tabular-nums">
      <span aria-hidden="true">{arrow.symbol}</span>
      <span className="sr-only">{arrow.label}</span>
      {pill.text}
    </Badge>
  );
};
