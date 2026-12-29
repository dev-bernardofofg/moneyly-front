'use client';

import { useAuth } from '@/contexts/auth-provider';
import {
  getMessagingClient,
  isPushConfigured,
  PUSH_FID_STORAGE_KEY,
  PUSH_OPT_OUT_STORAGE_KEY,
  VAPID_KEY,
} from '@/lib/firebase';
import {
  deleteNotificationsDevicesFid,
  getGetNotificationsQueryKey,
  postNotificationsDevices,
} from '@/api/generated/hooks/notifications/notifications';
import { useQueryClient } from '@tanstack/react-query';
import {
  onMessage,
  onRegistered,
  onUnregistered,
  register,
  unregister,
  type Messaging,
} from 'firebase/messaging';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import type { IPushNotifications, PushAction, PushStatus } from '@/types/hooks.type';
import { NOTIFICATIONS_QUERY_PARAMS } from '@/components/notifications/notification-bell.constant';
import { registerMessagingSw, watchNotificationPermission } from './use-push-notifications.helpers';

// Uma instância só, no PushProvider: cada chamada registraria o dispositivo de novo.
export const usePushRegistration = (): IPushNotifications => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PushStatus>('checking');
  const [fid, setFid] = useState<string | null>(null);
  const [pending, setPending] = useState<PushAction | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [permissionChanges, setPermissionChanges] = useState(0);
  const silentSyncRef = useRef<Promise<void> | null>(null);
  const deviceSyncRef = useRef<Promise<boolean> | null>(null);
  const enablingRef = useRef(false);

  /**
   * register() não devolve o FID — ele chega pelo handler de onRegistered, e o
   * SDK recusa registrar sem esse handler montado. Por isso o attach é feito
   * aqui e chamado tanto no efeito inicial quanto no enable().
   * Reatribuir o handler é seguro: o SDK guarda apenas o último.
   */
  const attachRegistrationHandlers = useCallback(
    (messaging: Messaging): Array<() => void> => [
      onRegistered(messaging, (registeredFid) => {
        // O SDK também entrega o FID por conta própria, com os avisos já desligados.
        if (localStorage.getItem(PUSH_OPT_OUT_STORAGE_KEY)) return;

        deviceSyncRef.current = postNotificationsDevices({ fid: registeredFid })
          .then(() => {
            localStorage.setItem(PUSH_FID_STORAGE_KEY, registeredFid);
            setFid(registeredFid);
            return true;
          })
          .catch((error) => {
            console.error('[push] falha ao registrar device', error);
            return false;
          });
      }),
      onUnregistered(messaging, (removedFid) => {
        localStorage.removeItem(PUSH_FID_STORAGE_KEY);
        setFid(null);
        void deleteNotificationsDevicesFid(removedFid).catch((error) =>
          console.error('[push] falha ao remover device', error)
        );
      }),
    ],
    []
  );

  // Estado inicial, listeners de registro e renovação silenciosa a cada sessão
  // (o SDK pode rotacionar o FID, e o backend precisa saber do novo).
  useEffect(() => {
    let active = true;
    let unsubscribes: Array<() => void> = [];

    const setup = async () => {
      const messaging = await getMessagingClient();
      if (!active) return;

      if (!messaging) {
        setStatus('unavailable');
        return;
      }

      const permission = Notification.permission;
      setStatus(permission);
      const storedFid = localStorage.getItem(PUSH_FID_STORAGE_KEY);
      setFid(storedFid);
      unsubscribes = attachRegistrationHandlers(messaging);

      const optedOut = localStorage.getItem(PUSH_OPT_OUT_STORAGE_KEY);
      const shouldRegister = permission === 'granted' && Boolean(user) && !optedOut;
      // Sem FID guardado a chave diria "Desligadas" até o registro terminar.
      setIsSyncing(shouldRegister && !storedFid);
      if (!shouldRegister) return;

      try {
        const serviceWorkerRegistration = await registerMessagingSw();
        await register(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration });
        await deviceSyncRef.current;
      } catch (error) {
        console.error('[push] falha ao sincronizar registro', error);
      } finally {
        // Um efeito mais novo já decidiu o estado dele.
        if (active) setIsSyncing(false);
      }
    };

    silentSyncRef.current = setup();

    return () => {
      active = false;
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [user, permissionChanges, attachRegistrationHandlers]);

  // Liberar ou bloquear pelo cadeado não recarrega a página. Durante o enable()
  // quem registra é ele.
  useEffect(
    () =>
      watchNotificationPermission(() => {
        if (!enablingRef.current) setPermissionChanges((count) => count + 1);
      }),
    []
  );

  // Push com o app em foco não passa pelo service worker: o Firebase entrega
  // aqui e nós mostramos um toast, além de atualizar o sino.
  useEffect(() => {
    if (status !== 'granted') return;

    let unsubscribe: (() => void) | undefined;

    const listen = async () => {
      const messaging = await getMessagingClient();
      if (!messaging) return;

      unsubscribe = onMessage(messaging, (payload) => {
        let data: Record<string, string> = {};
        if (payload.data != null) data = payload.data;
        const { title, body } = data;
        if (title) toast(title, { description: body });

        void queryClient.invalidateQueries({
          queryKey: getGetNotificationsQueryKey(NOTIFICATIONS_QUERY_PARAMS),
        });
      });
    };

    void listen();

    return () => unsubscribe?.();
  }, [status, queryClient]);

  const enable = useCallback(async () => {
    setPending('enable');
    enablingRef.current = true;
    try {
      const messaging = await getMessagingClient();
      if (!messaging) {
        setStatus('unavailable');
        return;
      }

      const permission = await Notification.requestPermission();
      setStatus(permission);

      if (permission !== 'granted') {
        if (permission === 'denied') {
          toastError('Notificações bloqueadas', {
            description: 'Libere as notificações nas configurações do navegador para este site.',
          });
        }
        return;
      }

      localStorage.removeItem(PUSH_OPT_OUT_STORAGE_KEY);
      attachRegistrationHandlers(messaging);
      const serviceWorkerRegistration = await registerMessagingSw();
      await register(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration });

      // O register resolve antes de o back conhecer o dispositivo.
      const registered = await deviceSyncRef.current;
      if (registered === false) {
        toastError('Não foi possível ativar as notificações');
        return;
      }
      toast.success('Notificações ativadas');
    } catch (error) {
      console.error('[push] falha ao ativar notificações', error);
      toastError('Não foi possível ativar as notificações');
    } finally {
      enablingRef.current = false;
      setPending(null);
    }
  }, [attachRegistrationHandlers]);

  const disable = useCallback(async () => {
    setPending('disable');
    try {
      // Um registro em andamento terminaria depois e religaria o dispositivo.
      await silentSyncRef.current;
      await deviceSyncRef.current;

      const storedFid = localStorage.getItem(PUSH_FID_STORAGE_KEY);

      const messaging = await getMessagingClient();
      if (messaging) await unregister(messaging);
      // Antes do DELETE: se ele falhar, a próxima carga não pode registrar de novo.
      localStorage.setItem(PUSH_OPT_OUT_STORAGE_KEY, '1');

      // Rede de segurança: se o unregister não emitiu onUnregistered (device
      // que já não estava registrado no FCM), removemos do backend na mão.
      if (storedFid) {
        await deleteNotificationsDevicesFid(storedFid);
        localStorage.removeItem(PUSH_FID_STORAGE_KEY);
      }

      setFid(null);
      toast.success('Notificações desativadas neste dispositivo');
    } catch (error) {
      console.error('[push] falha ao desativar notificações', error);
      toastError('Não foi possível desativar as notificações');
    } finally {
      setPending(null);
    }
  }, []);

  return {
    status,
    pending,
    isLoading: pending !== null || isSyncing,
    isSyncing,
    isEnabled: status === 'granted' && Boolean(fid),
    isConfigured: isPushConfigured,
    enable,
    disable,
  };
};
