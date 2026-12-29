'use client';

import { createContext, useContext } from 'react';
import { usePushRegistration } from '@/hooks/use-push-notifications';
import type { IPushNotifications } from '@/types/hooks.type';

const PushContext = createContext<IPushNotifications | undefined>(undefined);

export const PushProvider = ({ children }: React.PropsWithChildren) => {
  const push = usePushRegistration();

  return <PushContext.Provider value={push}>{children}</PushContext.Provider>;
};

export const usePushNotifications = () => {
  const context = useContext(PushContext);
  if (!context) throw new Error('usePushNotifications must be used within PushProvider');
  return context;
};
