'use client';

import { SwapFade } from '@/components/motions/swap-fade';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { IShortcutTileProps } from '@/types/routes-profile.type';
import { onlineManager } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import {
  loadingShortcutLabel,
  RETRY_LABEL,
  retryShortcutLabel,
  UNAVAILABLE_LABEL,
} from './profile.constant';
import { ShortcutBlock } from './shortcut-block';

export const ShortcutTile = ({
  title,
  href,
  Icon,
  state,
  onRetry,
  children,
}: IShortcutTileProps) => {
  const linkRef = useRef<HTMLAnchorElement>(null);

  return (
    <li className="min-w-0">
      <div className="glass relative flex h-[148px] flex-col gap-2 rounded-2xl border px-2.5 py-2.5 transition-[translate,border-color] hover:border-primary-strong motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none tablet:h-[160px] tablet:px-3.5 tablet:py-3 lg:max-xl:px-2.5">
        {/* O ::after cobre o painel: o que é clicável por cima fica em relative z-10. */}
        <Link
          ref={linkRef}
          href={href}
          className="flex items-center gap-2 text-[15px] font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          <Icon aria-hidden className="size-[18px] shrink-0" />
          <span className="truncate">{title}</span>
          <ChevronRight
            aria-hidden
            className="ml-auto size-4 shrink-0 text-muted-foreground max-[360px]:hidden"
          />
        </Link>
        <SwapFade swapKey={state} className="flex min-h-0 flex-1 flex-col gap-1.5">
          {state === 'loading' && (
            <>
              <Skeleton
                role="status"
                aria-label={loadingShortcutLabel(title)}
                className="pointer-events-none flex-1 rounded-[10px] motion-reduce:animate-none"
              />
              <Skeleton
                aria-hidden
                className="pointer-events-none h-3.5 w-[70%] motion-reduce:animate-none"
              />
            </>
          )}
          {state === 'error' && (
            <>
              <div className="flex min-h-0 flex-1">
                <ShortcutBlock tone="empty" className="text-muted-foreground">
                  {UNAVAILABLE_LABEL}
                </ShortcutBlock>
              </div>
              <Button
                type="button"
                variant="input"
                size="xs"
                aria-label={retryShortcutLabel(title)}
                className="relative z-10 h-8 self-start text-[13px]"
                onClick={() => {
                  // O botão some ao recarregar: o foco vai para o link do painel. Sem rede ele fica.
                  if (onlineManager.isOnline()) linkRef.current?.focus();
                  onRetry();
                }}
              >
                {RETRY_LABEL}
              </Button>
            </>
          )}
          {state === 'ready' && children}
        </SwapFade>
      </div>
    </li>
  );
};
