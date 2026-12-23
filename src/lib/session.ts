import { unregister } from 'firebase/messaging';
import { deleteSessionCookie } from '@/lib/cookies';
import { getMessagingClient, PUSH_FID_STORAGE_KEY } from '@/lib/firebase';
import { PUSH_UNREGISTER_TIMEOUT_MS } from '@/lib/session.constant';

const unregisterPushDevice = async (): Promise<void> => {
  const messaging = await getMessagingClient();
  if (messaging) await unregister(messaging);
};

const waitAtMost = (task: Promise<void>, ms: number): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    task.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      () => {
        clearTimeout(timer);
        resolve();
      }
    );
  });

// Tira a inscrição do FCM sem prender o logout se o serviço não responder.
export const releasePushSubscription = () =>
  waitAtMost(unregisterPushDevice(), PUSH_UNREGISTER_TIMEOUT_MS);

export const endExpiredSession = async (): Promise<void> => {
  deleteSessionCookie('auth_token');
  deleteSessionCookie('refresh_token');
  localStorage.removeItem('auth_user');

  // Sem token não dá para avisar o back; ao menos o aparelho para de receber o push.
  const pushFid = localStorage.getItem(PUSH_FID_STORAGE_KEY);
  localStorage.removeItem(PUSH_FID_STORAGE_KEY);
  if (pushFid) await releasePushSubscription();

  window.location.href = '/auth';
};
