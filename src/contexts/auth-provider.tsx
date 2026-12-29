'use client';

import { postAuthLogout } from '@/api/generated/hooks/auth/auth';
import { deleteNotificationsDevicesFid } from '@/api/generated/hooks/notifications/notifications';
import { PERIOD_STORAGE_KEY } from '@/contexts/period.constant';
import { deleteSessionCookie, getCookie, setSessionCookie } from '@/lib/cookies';
import { PUSH_FID_STORAGE_KEY } from '@/lib/firebase';
import { releasePushSubscription } from '@/lib/session';
import { SETUP_CHECKLIST_DISMISS_KEY } from '@/lib/session.constant';
import { createContext, useContext, useRef, useState } from 'react';
import { User } from '@/api/generated';
import { keepGoogleLink } from './auth-provider.helpers';
import type { AuthSuccessResponse, IAuthContextProps } from '@/types/contexts.type';

const AuthContext = createContext<IAuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: React.PropsWithChildren) => {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    // Os cookies são de sessão: sem eles, o usuário guardado é de quem já fechou o navegador.
    if (!getCookie('auth_token') && !getCookie('refresh_token')) {
      localStorage.removeItem('auth_user');
      return null;
    }
    try {
      const stored = localStorage.getItem('auth_user');
      return stored ? (JSON.parse(stored) as User) : null;
    } catch {
      localStorage.removeItem('auth_user');
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return getCookie('auth_token') || null;
  });

  const setAuth = ({ data }: AuthSuccessResponse) => {
    setUser(data.user);
    setToken(data.accessToken);
    localStorage.setItem('auth_user', JSON.stringify(data.user));
    setSessionCookie('auth_token', data.accessToken);
    if (data.refreshToken) {
      setSessionCookie('refresh_token', data.refreshToken);
    }
  };

  const updateUser = (userData: User) => {
    setUser((current) => {
      const next = keepGoogleLink(userData, current);
      localStorage.setItem('auth_user', JSON.stringify(next));
      return next;
    });
  };

  const endSession = async () => {
    // Espera as chamadas antes de apagar os cookies: sem o token elas dão 401 e o
    // interceptor de refresh recria a sessão de quem acabou de sair.
    const refreshToken = getCookie('refresh_token');
    const pushFid = localStorage.getItem(PUSH_FID_STORAGE_KEY);
    const requests: Promise<unknown>[] = [];
    if (refreshToken) requests.push(postAuthLogout({ refreshToken }));
    if (pushFid) requests.push(deleteNotificationsDevicesFid(pushFid));
    await Promise.allSettled(requests);
    if (pushFid) await releasePushSubscription();

    deleteSessionCookie('auth_token');
    deleteSessionCookie('refresh_token');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem(PUSH_FID_STORAGE_KEY);
    localStorage.removeItem(PERIOD_STORAGE_KEY);
    localStorage.removeItem(SETUP_CHECKLIST_DISMISS_KEY);
    // Recarga completa: zera o cache de queries e o período em memória.
    window.location.assign('/auth');
  };

  const signOutRef = useRef<Promise<void> | null>(null);

  // Toque duplo em "Sair" não repete as chamadas.
  const signOut = () => {
    if (!signOutRef.current) signOutRef.current = endSession();
    return signOutRef.current;
  };

  return (
    <AuthContext.Provider value={{ user, token, setAuth, updateUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
