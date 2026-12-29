'use client';

import { ThemeRadioGroup } from '@/components/elements/theme-radio-group';
import { isClient, isServer, subscribeNothing } from '@/lib/hydration';
import { Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useId, useSyncExternalStore } from 'react';
import { InstallSetting } from './install-setting';
import {
  APPEARANCE_TITLE,
  DEVICE_TITLE,
  SETTING_ICON_CLASS,
  SETTING_LINE_CLASS,
} from './profile.constant';
import { describeTheme } from './profile.helpers';
import { PushSetting } from './push-setting';

export const DevicePanel = () => {
  const headingId = useId();
  const appearanceId = useId();
  const { theme, resolvedTheme } = useTheme();
  // O servidor não conhece o tema guardado.
  const mounted = useSyncExternalStore(subscribeNothing, isClient, isServer);

  let themeStatus = '';
  if (mounted && theme && resolvedTheme) themeStatus = describeTheme(theme, resolvedTheme);

  return (
    <section
      aria-labelledby={headingId}
      className="glass flex min-w-0 flex-col rounded-2xl border px-3.5 tablet:col-span-2 tablet:row-start-2 tablet:px-5 lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1"
    >
      <h2 id={headingId} className="pt-2.5 text-[17px] font-semibold tablet:pt-3.5">
        {DEVICE_TITLE}
      </h2>
      <div className="py-2 tablet:py-3.5">
        <div className={SETTING_LINE_CLASS}>
          <span aria-hidden className={SETTING_ICON_CLASS}>
            <Sun className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id={appearanceId} className="text-[15px] font-semibold">
              {APPEARANCE_TITLE}
            </h3>
            <p className="min-h-[18px] text-[13px] font-medium text-muted-foreground">
              {themeStatus}
            </p>
          </div>
        </div>
        <div className="mt-1.5 tablet:mt-2">
          <ThemeRadioGroup labelledBy={appearanceId} variant="preview" />
        </div>
      </div>
      <PushSetting />
      <InstallSetting />
    </section>
  );
};
