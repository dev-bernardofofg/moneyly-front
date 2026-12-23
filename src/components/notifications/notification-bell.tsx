'use client';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import {
  getGetNotificationsQueryKey,
  useGetNotifications,
  usePatchNotificationsIdRead,
  usePatchNotificationsReadAll,
} from '@/api/generated/hooks/notifications/notifications';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, BellRing, Check } from 'lucide-react';
import { useState } from 'react';
import { NOTIFICATIONS_QUERY_PARAMS } from './notification-bell.constant';
import { notificationIcon } from './notification-bell.helpers';

export const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const push = usePushNotifications();

  const { data } = useGetNotifications(NOTIFICATIONS_QUERY_PARAMS, {
    query: { queryKey: getGetNotificationsQueryKey(NOTIFICATIONS_QUERY_PARAMS) },
  });

  const notifications = data?.data == null ? [] : data.data;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getGetNotificationsQueryKey(NOTIFICATIONS_QUERY_PARAMS),
    });

  const { mutate: markRead } = usePatchNotificationsIdRead({
    mutation: { onSuccess: invalidate },
  });
  const { mutate: markAllRead } = usePatchNotificationsReadAll({
    mutation: { onSuccess: invalidate },
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Notificações${unreadCount ? ` (${unreadCount} não lidas)` : ''}`}
          className="relative flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold leading-4 text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="max-h-[min(34rem,80vh)] w-[420px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-0 shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
        align="end"
      >
        <div className="flex items-center justify-between px-5 py-4">
          <h4 className="text-lg font-semibold">Notificações</h4>
          {unreadCount > 0 && (
            <Button
              variant="link"
              size="sm"
              onClick={() => markAllRead()}
              className="h-auto p-0 text-sm font-medium"
            >
              Marcar todas como lidas
            </Button>
          )}
        </div>

        {/* Só oferecemos o push quando o Firebase está configurado e o browser
            suporta — em iOS fora do modo standalone, por exemplo, não há API. */}
        {push.isConfigured && push.status !== 'unavailable' && push.status !== 'checking' && (
          <Button
            variant="ghost"
            size="sm"
            disabled={push.isLoading || push.status === 'denied'}
            onClick={() => (push.isEnabled ? push.disable() : push.enable())}
            className="mx-5 mb-3 h-8 w-[calc(100%-2.5rem)] justify-start gap-2 px-2 text-xs"
          >
            {push.isEnabled ? (
              <>
                <BellOff className="size-4" />
                Desativar notificações neste dispositivo
              </>
            ) : (
              <>
                <BellRing className="size-4" />
                {push.status === 'denied'
                  ? 'Notificações bloqueadas no navegador'
                  : 'Ativar notificações neste dispositivo'}
              </>
            )}
          </Button>
        )}

        <Separator />

        <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Bell className="mx-auto mb-2 size-8 opacity-50" />
              <p className="text-sm">Nenhuma notificação</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`border-t border-border px-5 py-4 transition-colors first:border-t-0 ${n.isRead ? '' : 'bg-highlight'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-1 items-start gap-2">
                    {notificationIcon(n)}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[15px] text-foreground ${n.isRead ? 'font-medium' : 'font-semibold'}`}
                      >
                        {n.title}
                      </p>
                      <p className="mt-1 text-[13px] text-muted-foreground">{n.message}</p>
                    </div>
                  </div>
                  {!n.isRead && (
                    <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  )}
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markRead({ id: n.id })}
                      className="size-6 p-0 hover:bg-income/10"
                      aria-label="Marcar como lida"
                    >
                      <Check className="size-3 text-income-strong" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
