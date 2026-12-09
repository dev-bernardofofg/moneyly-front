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
import { notificationIcon } from './notification-bell.helpers';

export const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const push = usePushNotifications();

  const { data } = useGetNotifications(
    { page: 1, limit: 20 },
    { query: { queryKey: getGetNotificationsQueryKey({ page: 1, limit: 20 }) } }
  );

  const notifications = data?.data == null ? [] : data.data;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getGetNotificationsQueryKey({ page: 1, limit: 20 }),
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
            <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-4 text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="max-h-[min(34rem,80vh)] w-[420px] max-w-[calc(100vw-2rem)] overflow-hidden"
        align="end"
      >
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold">Notificações</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllRead()}
              className="h-6 px-2 text-xs"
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
            className="mb-3 h-8 w-full justify-start gap-2 px-2 text-xs"
          >
            {push.isEnabled ? (
              <>
                <BellOff className="size-3.5" />
                Desativar notificações neste dispositivo
              </>
            ) : (
              <>
                <BellRing className="size-3.5" />
                {push.status === 'denied'
                  ? 'Notificações bloqueadas no navegador'
                  : 'Ativar notificações neste dispositivo'}
              </>
            )}
          </Button>
        )}

        <Separator className="mb-3" />

        <div className="max-h-[min(24rem,60vh)] space-y-2 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Bell className="mx-auto mb-2 size-8 opacity-50" />
              <p className="text-sm">Nenhuma notificação</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl p-3 transition-colors ${n.isRead ? '' : 'bg-highlight'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-1 items-start gap-2">
                    {notificationIcon(n)}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm text-foreground ${n.isRead ? 'font-medium' : 'font-semibold'}`}
                      >
                        {n.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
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
