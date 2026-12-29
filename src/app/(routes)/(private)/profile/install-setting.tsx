'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { usePwaInstall } from '@/contexts/pwa-install-provider';
import { cn } from '@/lib/utils';
import { Download } from 'lucide-react';
import { useRef } from 'react';
import {
  HOW_TO_INSTALL_LABEL,
  INSTALL_LABEL,
  INSTALL_STATUS_LABELS,
  INSTALL_TITLE,
  INSTALLING_LABEL,
  IOS_DIALOG_CLOSE_LABEL,
  IOS_DIALOG_TITLE,
  IOS_STEPS,
  SETTING_ICON_CLASS,
  SETTING_LINE_CLASS,
  SETTING_ROW_CLASS,
} from './profile.constant';

export const InstallSetting = () => {
  const { state, isInstalling, install } = usePwaInstall();
  const statusRef = useRef<HTMLParagraphElement>(null);

  let buttonLabel = INSTALL_LABEL;
  let progress = '';
  if (isInstalling) {
    buttonLabel = INSTALLING_LABEL;
    progress = INSTALLING_LABEL;
  }

  const handleInstall = async () => {
    if (isInstalling) return;
    await install();
    // O convite só vale uma vez e o botão some: o foco fica na linha.
    statusRef.current?.focus();
  };

  return (
    <div className={SETTING_ROW_CLASS}>
      <div className={SETTING_LINE_CLASS}>
        <span aria-hidden className={SETTING_ICON_CLASS}>
          <Download className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">{INSTALL_TITLE}</h3>
          <p
            ref={statusRef}
            role="status"
            tabIndex={-1}
            className={cn(
              'flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
              state === 'installed' && 'text-income-strong'
            )}
          >
            {state === 'installed' && <span aria-hidden>▲</span>}
            {INSTALL_STATUS_LABELS[state]}
          </p>
        </div>
        {state === 'available' && (
          <Button
            type="button"
            aria-disabled={isInstalling}
            className="aria-disabled:cursor-progress aria-disabled:opacity-50"
            onClick={() => void handleInstall()}
          >
            {buttonLabel}
          </Button>
        )}
        {state === 'ios' && (
          <BaseDialog
            title={IOS_DIALOG_TITLE}
            trigger={
              <Button type="button" variant="input" className="px-3 tablet:px-4">
                {HOW_TO_INSTALL_LABEL}
              </Button>
            }
          >
            <ol className="flex flex-col gap-2">
              {IOS_STEPS.map(({ id, Icon, text }) => (
                <li
                  key={id}
                  className="flex items-center gap-2.5 rounded-xl border border-border px-3 py-2"
                >
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {text}
                </li>
              ))}
            </ol>
            <DialogClose asChild>
              <Button type="button" variant="input">
                {IOS_DIALOG_CLOSE_LABEL}
              </Button>
            </DialogClose>
          </BaseDialog>
        )}
        <span role="status" className="sr-only">
          {progress}
        </span>
      </div>
    </div>
  );
};
