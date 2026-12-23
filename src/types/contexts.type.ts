import type { PostAuthSignIn200, User } from '@/api/generated';
import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';

export type AuthSuccessResponse = PostAuthSignIn200;

export interface AuthContextProps {
  user: User | null;
  token: string | null;
  setAuth: (response: AuthSuccessResponse) => void;
  updateUser: (userData: User) => void;
  signOut: () => Promise<void>;
}

export interface PeriodContextType {
  selectedPeriodId: string | null;
  setSelectedPeriodId: (periodId: string) => void;
  periods: FinancialPeriodSummary[];
  setPeriods: (periods: FinancialPeriodSummary[]) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export interface PeriodProviderProps {
  children: React.ReactNode;
}
