'use client';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { usePwaInstall } from '@/contexts/pwa-install-provider';
import { Download } from 'lucide-react';
import type { IInstallPWAButtonProps } from '@/types/components-layout.type';

export function InstallPWAButton({
  rail = false,
  row = false,
  onInstallEnd,
}: IInstallPWAButtonProps) {
  const { state, isInstalling, install } = usePwaInstall();

  if (state !== 'available') return null;

  const handleInstall = async () => {
    await install();
    onInstallEnd?.();
  };

  if (row) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        disabled={isInstalling}
        className="flex h-14 w-full items-center gap-3 text-left text-base font-medium text-foreground disabled:opacity-40"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Download className="size-5" aria-hidden />
        </span>
        {isInstalling ? 'Instalando...' : 'Instalar app'}
      </button>
    );
  }

  if (rail) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={handleInstall}
            disabled={isInstalling}
            aria-label="Instalar app"
          >
            <Download className="size-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right">Instalar app</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={handleInstall}
      disabled={isInstalling}
      className="w-full gap-2"
    >
      <Download className="size-[18px]" />
      {isInstalling ? 'Instalando...' : 'Instalar app'}
    </Button>
  );
}
