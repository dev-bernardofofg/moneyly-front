import { messagingSwUrl } from '@/lib/firebase';

/**
 * O escopo isola este SW do /sw.js do PWA (que controla '/'). É o mesmo escopo
 * que o SDK do Firebase usa quando registra sozinho.
 */
const MESSAGING_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

export const registerMessagingSw = (): Promise<ServiceWorkerRegistration> =>
  navigator.serviceWorker.register(messagingSwUrl(), { scope: MESSAGING_SW_SCOPE });

// Sem a Permissions API não há aviso: o estado só muda na próxima carga.
export const watchNotificationPermission = (onChange: () => void): (() => void) => {
  let active = true;
  let permissionStatus: PermissionStatus | undefined;

  const watch = async () => {
    if (!navigator.permissions) return;

    try {
      const result = await navigator.permissions.query({ name: 'notifications' });
      if (!active) return;

      permissionStatus = result;
      permissionStatus.addEventListener('change', onChange);
    } catch (error) {
      console.error('[push] falha ao observar a permissão', error);
    }
  };

  void watch();

  return () => {
    active = false;
    permissionStatus?.removeEventListener('change', onChange);
  };
};
