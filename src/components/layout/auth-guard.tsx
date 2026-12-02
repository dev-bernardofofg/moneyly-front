'use client';

import { useAuth } from '@/contexts/auth-provider';
import { LoadingScreen } from '@/components/layout/loading-screen';
import type { AuthGuardProps } from '@/types/components-layout.type';

export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, token } = useAuth();
  const isChecking = user === null && token === null;

  if (isChecking) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
};
