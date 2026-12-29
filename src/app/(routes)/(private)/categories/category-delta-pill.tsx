import { DeltaPill } from '@/components/cards/delta-pill';
import { describeFlowDelta } from '@/components/cards/delta-pill.helpers';
import { Badge } from '@/components/ui/badge';
import type { ICategoryDeltaPillProps } from '@/types/routes-categories.type';
import { ON_AVERAGE_WORDS } from './category.constant';
import { flowOf } from './category.helpers';

export const CategoryDeltaPill = ({ tile }: ICategoryDeltaPillProps) => {
  const { kind, amount, average, deltaPct } = tile;
  if (deltaPct === null || !amount) return null;
  const described = describeFlowDelta(deltaPct, flowOf(kind));
  if (described) return <DeltaPill pill={described} />;
  if (average === null) return null;
  return <Badge variant="secondary">{ON_AVERAGE_WORDS}</Badge>;
};
