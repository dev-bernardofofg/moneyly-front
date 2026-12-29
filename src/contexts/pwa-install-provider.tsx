'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { subscribeNothing } from '@/lib/hydration';
import { platformInstallState, serverInstallState } from '@/lib/pwa';
import { toastError } from '@/lib/toast';
import type { IBeforeInstallPromptEvent, IPwaInstallContext } from '@/types/contexts.type';

const PwaInstallContext = createContext<IPwaInstallContext | undefined>(undefined);

export const PwaInstallProvider = ({ children }: React.PropsWithChildren) => {
  const platform = useSyncExternalStore(subscribeNothing, platformInstallState, serverInstallState);
  const [promptEvent, setPromptEvent] = useState<IBeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const keepPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as IBeforeInstallPromptEvent);
    };
    const markInstalled = () => setIsInstalled(true);

    window.addEventListener('beforeinstallprompt', keepPrompt);
    window.addEventListener('appinstalled', markInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', keepPrompt);
      window.removeEventListener('appinstalled', markInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) return;

    setIsInstalling(true);
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // O appinstalled pode demorar ou não vir: sem isto a linha diria que não houve oferta.
      if (outcome === 'accepted') setIsInstalled(true);
    } catch {
      toastError('Não foi possível instalar o app');
    } finally {
      // O evento só vale uma vez. Um convite novo, chegado nesse meio tempo, fica.
      setPromptEvent((current) => (current === promptEvent ? null : current));
      setIsInstalling(false);
    }
  };

  let state = platform;
  if (promptEvent) state = 'available';
  if (isInstalled) state = 'installed';

  return (
    <PwaInstallContext.Provider value={{ state, isInstalling, install }}>
      {children}
    </PwaInstallContext.Provider>
  );
};

export const usePwaInstall = () => {
  const context = useContext(PwaInstallContext);
  if (!context) throw new Error('usePwaInstall must be used within PwaInstallProvider');
  return context;
};
