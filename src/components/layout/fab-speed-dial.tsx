'use client';

import { BaseDialog } from '@/components/portals/base-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { FAB_HIDE_SCROLL_THRESHOLD } from '@/components/layout/fab-speed-dial.constant';
import { useHideOnScroll } from '@/hooks/use-hide-on-scroll';
import { useIsMobile } from '@/hooks/use-mobile';
import { useEffect, useState } from 'react';
import type { IFabSpeedDialProps } from '@/types/components-layout.type';

// celular: nav de 68px + gap de 8px; tablet não tem nav
const BTN_BOTTOM_WITH_NAV = 76;
const BTN_BOTTOM_NO_NAV = 24;
const BTN_SIZE_AND_GAP = 56 + 12;
// A barra de paginação publica a própria altura em --pagination-offset.
const withPaginationOffset = (bottom: number) =>
  `calc(${bottom}px + var(--pagination-offset, 0px))`;

export const FabSpeedDial = ({ actions }: IFabSpeedDialProps) => {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const scrollingDown = useHideOnScroll(FAB_HIDE_SCROLL_THRESHOLD);
  // Rolando para baixo a pessoa está lendo: o botão sai de cima dos valores. Com o menu aberto ele fica.
  const hidden = scrollingDown && !open;
  const BTN_BOTTOM = isMobile ? BTN_BOTTOM_WITH_NAV : BTN_BOTTOM_NO_NAV;
  const ITEMS_BOTTOM = BTN_BOTTOM + BTN_SIZE_AND_GAP;

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setOpen(false)} />}

      {/* Itens — container ancorado acima do botão, abre pra cima */}
      <div
        data-testid="fab-actions"
        inert={!open}
        className="fixed right-6 z-50 flex flex-col-reverse items-end gap-3"
        style={{ bottom: withPaginationOffset(ITEMS_BOTTOM) }}
      >
        {actions.map((action, i) => (
          <div
            key={action.label}
            className={cn(
              'flex items-center gap-2 transition-[opacity,transform] duration-200 motion-reduce:transition-none',
              open
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 translate-y-2 pointer-events-none'
            )}
            style={{ transitionDelay: open ? `${i * 50}ms` : '0ms' }}
          >
            <span className="rounded-md border border-border bg-background px-3 py-1 text-sm font-medium shadow-md">
              {action.label}
            </span>
            {'href' in action ? (
              <Button
                asChild
                size="icon"
                variant="secondary"
                className="size-12 rounded-full shadow-md"
              >
                <Link href={action.href} aria-label={action.label} onClick={() => setOpen(false)}>
                  <action.icon className="size-5" />
                </Link>
              </Button>
            ) : (
              <BaseDialog
                title={action.dialogTitle}
                description={action.dialogDescription}
                trigger={
                  <Button
                    size="icon"
                    variant="secondary"
                    className="size-12 rounded-full shadow-md"
                    aria-label={action.label}
                    onClick={() => setOpen(false)}
                  >
                    <action.icon className="size-5" />
                  </Button>
                }
              >
                {action.children}
              </BaseDialog>
            )}
          </div>
        ))}
      </div>

      {/* Botão FAB */}
      <div
        className={cn(
          'fixed right-6 z-50 transition-[opacity,transform] duration-200 motion-reduce:transition-none focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100',
          hidden && 'pointer-events-none translate-y-4 opacity-0'
        )}
        style={{ bottom: withPaginationOffset(BTN_BOTTOM) }}
      >
        <Button
          size="icon"
          className="size-14 rounded-full shadow-lg"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
        >
          <Plus
            className={cn(
              'size-6 transition-transform duration-200 motion-reduce:transition-none',
              open && 'rotate-45'
            )}
          />
        </Button>
      </div>
    </>
  );
};
