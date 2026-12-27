'use client';

import { PERIOD_STORAGE_KEY } from '@/contexts/period.constant';
import { effectivePeriodId } from '@/hooks/use-periods.helpers';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { IPeriodContextType, IPeriodProviderProps } from '@/types/contexts.type';

const PeriodContext = createContext<IPeriodContextType | undefined>(undefined);

export const PeriodProvider = ({ children }: IPeriodProviderProps) => {
  const [selectedPeriodId, setSelectedPeriodIdState] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(PERIOD_STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setSelectedPeriodIdState(stored);
  }, []);
  const [periods, setPeriods] = useState<FinancialPeriodSummary[]>([]);
  const [loading, setLoading] = useState(false);

  // Persistir período selecionado no localStorage
  const setSelectedPeriodId = useCallback((periodId: string) => {
    setSelectedPeriodIdState(periodId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(PERIOD_STORAGE_KEY, periodId);
    }
  }, []);

  // Sincronizar entre abas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === PERIOD_STORAGE_KEY && e.newValue) {
        setSelectedPeriodIdState(e.newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <PeriodContext.Provider
      value={{
        selectedPeriodId: effectivePeriodId(periods, selectedPeriodId),
        setSelectedPeriodId,
        periods,
        setPeriods,
        loading,
        setLoading,
      }}
    >
      {children}
    </PeriodContext.Provider>
  );
};

export const usePeriod = () => {
  const context = useContext(PeriodContext);
  if (context === undefined) {
    throw new Error('usePeriod must be used within a PeriodProvider');
  }
  return context;
};
