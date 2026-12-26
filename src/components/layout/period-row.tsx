'use client';

import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { useIsMobile } from '@/hooks/use-mobile';
import type { IPeriodSlotProps } from '@/types/period.type';

// O seletor de período mora no header a partir de 768 px; só no celular ele desce para o corpo.
export const PeriodRow = ({ disabled }: IPeriodSlotProps) => {
  const isMobile = useIsMobile();

  if (!isMobile) return null;
  return <PeriodNavigatorWrapper disabled={disabled} />;
};
