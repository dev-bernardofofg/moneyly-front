'use client';

import { Switch } from '@/components/ui/switch';
import { usePushNotifications } from '@/contexts/push-provider';
import { usePwaInstall } from '@/contexts/pwa-install-provider';
import { cn } from '@/lib/utils';
import { BellOff, BellRing, Loader2 } from 'lucide-react';
import { useId } from 'react';
import { PUSH_TITLE, SETTING_ICON_CLASS, SETTING_ROW_CLASS } from './profile.constant';
import { describePush } from './profile.helpers';

export const PushSetting = () => {
  const titleId = useId();
  const statusId = useId();
  const hintId = useId();
  const { status, isConfigured, isEnabled, pending, enable, disable } = usePushNotifications();
  const { state } = usePwaInstall();
  const view = describePush({ status, isConfigured, isEnabled, pending, installState: state });

  const handleChange = (checked: boolean) => {
    if (view.busy) return;
    if (checked) void enable();
    else void disable();
  };

  return (
    <div className={SETTING_ROW_CLASS}>
      <div className="flex min-h-11 items-center gap-3">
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
        {/* Em andamento é aria-disabled: disabled tiraria o foco da chave. */}
        <Switch
          checked={view.checked}
          disabled={view.disabled && !view.busy}
          aria-disabled={view.busy}
          aria-busy={view.busy}
          aria-labelledby={titleId}
          aria-describedby={`${statusId} ${hintId}`}
          className="aria-disabled:cursor-progress aria-disabled:opacity-50"
          onCheckedChange={handleChange}
        />
      </div>
      <p id={hintId} className="ml-[52px] mt-0.5 text-[12.5px] text-muted-foreground">
        {view.hint}
      </p>
    </div>
  );
};
