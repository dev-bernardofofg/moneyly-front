'use client';

import { useEffect } from 'react';
import { SERVICE_WORKER_URL } from './service-worker.constant';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const registerWorker = () => {
      navigator.serviceWorker
        .register(SERVICE_WORKER_URL, { updateViaCache: 'none' })
        .then((registration) => registration.update())
        .catch(() => {});
    };

    // Se a hidratação termina depois do `load`, o evento já passou e o listener nunca dispara.
    if (document.readyState === 'complete') {
      registerWorker();
      return;
    }

    window.addEventListener('load', registerWorker);
    return () => window.removeEventListener('load', registerWorker);
  }, []);

  return null;
}
