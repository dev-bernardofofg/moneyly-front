'use client';

import { PeriodNavigatorWrapper } from '@/components/layout/period-navigator-wrapper';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';

// O seletor de período mora no header acima de 996 px; abaixo disso ele desce para o corpo.
export const PeriodRow = () => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();

  if (!isMobile && !isTablet) return null;
  return <PeriodNavigatorWrapper />;
};
