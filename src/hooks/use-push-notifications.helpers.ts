import { messagingSwUrl } from '@/lib/firebase';

/**
 * O escopo isola este SW do /sw.js do PWA (que controla '/'). É o mesmo escopo
 * que o SDK do Firebase usa quando registra sozinho.
 */
const MESSAGING_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

export const registerMessagingSw = (): Promise<ServiceWorkerRegistration> =>
  navigator.serviceWorker.register(messagingSwUrl(), { scope: MESSAGING_SW_SCOPE });
