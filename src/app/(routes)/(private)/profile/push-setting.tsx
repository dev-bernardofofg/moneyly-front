'use client';

import { Switch } from '@/components/ui/switch';
import { usePushNotifications } from '@/contexts/push-provider';
import { usePwaInstall } from '@/contexts/pwa-install-provider';
import { cn } from '@/lib/utils';
import { BellOff, BellRing, Loader2 } from 'lucide-react';
import { useId } from 'react';
import {
  PUSH_TITLE,
  SETTING_ICON_CLASS,
  SETTING_LINE_CLASS,
  SETTING_ROW_CLASS,
} from './profile.constant';
import { describePush } from './profile.helpers';

export const PushSetting = () => {
  const titleId = useId();
  const statusId = useId();
  const hintId = useId();
  const push = usePushNotifications();
  const { status, isConfigured, isEnabled, isSyncing, pending, enable, disable } = push;
  const { state } = usePwaInstall();
  const view = describePush({
    status,
    isConfigured,
    isEnabled,
    isSyncing,
    pending,
    installState: state,
  });

  const handleChange = (checked: boolean) => {
    if (view.disabled) return;
    if (checked) void enable();
    else void disable();
  };

  return (
    <div className={SETTING_ROW_CLASS}>
      <div className={SETTING_LINE_CLASS}>
        <span aria-hidden className={SETTING_ICON_CLASS}>
          <BellRing className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-[15px] font-semibold">
            {PUSH_TITLE}
          </h3>
          <p
            id={statusId}
            role="status"
            className={cn(
              'flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground',
              view.tone === 'good' && 'text-income-strong',
              view.tone === 'bad' && 'text-expense-strong'
            )}
          >
            {view.busy && (
              <Loader2
                aria-hidden
                className="size-3 shrink-0 animate-spin motion-reduce:animate-none"
              />
            )}
            {view.tone === 'good' && <span aria-hidden>▲</span>}
            {view.tone === 'bad' && <BellOff aria-hidden className="size-3.5 shrink-0" />}
            {view.text}
          </p>
        </div>
        {/* Sempre aria-disabled: disabled tiraria o foco, também quando a ação termina bloqueada. */}
        <Switch
          checked={view.checked}
          aria-disabled={view.disabled}
          aria-busy={view.busy}
          aria-labelledby={titleId}
          aria-describedby={`${statusId} ${hintId}`}
          className={cn(
            'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
            view.busy && 'aria-disabled:cursor-progress'
          )}
          onCheckedChange={handleChange}
        />
      </div>
      <p
        id={hintId}
        className="mt-0.5 min-[390px]:ml-12 tablet:ml-[52px] text-[12.5px] text-muted-foreground"
      >
        {view.hint}
      </p>
    </div>
  );
};
