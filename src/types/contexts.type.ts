import type { PostAuthSignIn200, User } from '@/api/generated';
import type { Period } from '@/types/period.type';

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
  periods: Period[];
  setPeriods: (periods: Period[]) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export interface PeriodProviderProps {
  children: React.ReactNode;
}
