'use client';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { usePWA } from '@/hooks/use-pwa';
import { Download } from 'lucide-react';
import { useState } from 'react';
import type { InstallPWAButtonProps } from '@/types/components-layout.type';

export function InstallPWAButton({ rail = false, row = false }: InstallPWAButtonProps) {
  const { isInstallable, installPWA } = usePWA();
  const [isInstalling, setIsInstalling] = useState(false);

  const handleInstall = async () => {
    if (!isInstallable) return;

    setIsInstalling(true);
    try {
      await installPWA();
    } catch (error) {
      console.error('Error installing PWA:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  if (!isInstallable) return null;

  if (row) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        disabled={isInstalling}
        className="flex h-14 w-full items-center gap-3.5 text-left text-base font-medium text-foreground disabled:opacity-40"
      >
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-muted">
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
