'use client';

import { GoogleOAuthProvider } from '@react-oauth/google';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/auth-provider';
import { PeriodProvider } from '@/contexts/period-provider';
import { PwaInstallProvider } from '@/contexts/pwa-install-provider';
import { QUERY_STALE_TIME_MS } from '@/contexts/query.constant';
import { ThemeProvider } from '@/contexts/theme-provider';
import { MotionConfig } from 'motion/react';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: QUERY_STALE_TIME_MS,
      retry: 1,
    },
  },
});

export const Contexts = ({ children }: React.PropsWithChildren) => {
  return (
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
          <AuthProvider>
            <ThemeProvider>
              <PeriodProvider>
                <PwaInstallProvider>
                  <MotionConfig reducedMotion="user">{children}</MotionConfig>
                </PwaInstallProvider>
              </PeriodProvider>
            </ThemeProvider>
          </AuthProvider>
        </GoogleOAuthProvider>
      </NuqsAdapter>
    </QueryClientProvider>
  );
};
