'use client';

import { useAuth } from '@/contexts/auth-provider';
import { cn } from '@/lib/utils';
import { LogOut, MoreHorizontal } from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { InstallPWAButton } from '@/components/layout/install-pwa-button';
import { BOTTOM_NAV_ITEMS, MORE_NAV_ITEMS } from '@/components/layout/navigation';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { TAB_CLASS, THEME_OPTIONS } from '@/components/layout/bottom-nav.constant';

export const BottomNav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { signOut } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreActive = MORE_NAV_ITEMS.some((item) => pathname === item.href);

  return (
    <>
      <nav
        aria-label="Navegação principal"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-[68px] items-center border-t border-border bg-background tablet:hidden"
      >
        {BOTTOM_NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(TAB_CLASS, active ? 'text-primary-strong' : 'text-muted-foreground')}
            >
              <Icon className="size-[22px]" />
              <span>{label}</span>
            </Link>
          );
        })}

        <button
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
          className={cn(TAB_CLASS, isMoreActive ? 'text-primary-strong' : 'text-muted-foreground')}
        >
          <MoreHorizontal className="size-[22px]" />
          <span>Mais</span>
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-10">
          <SheetHeader className="mb-2">
            <SheetTitle>Mais opções</SheetTitle>
            <SheetDescription className="sr-only">Outras telas, aparência e conta</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-1">
            {MORE_NAV_ITEMS.map(({ href, icon: Icon, label }) => (
              <button
                key={href}
                onClick={() => {
                  router.push(href);
                  setMoreOpen(false);
                }}
                className={cn(
                  'flex h-12 items-center gap-3 rounded-[10px] px-3 text-[15px] transition-colors',
                  pathname === href
                    ? 'bg-muted font-semibold text-foreground'
                    : 'font-medium text-foreground hover:bg-muted'
                )}
              >
                <Icon className={cn('size-5', pathname === href && 'text-primary-strong')} />
                {label}
              </button>
            ))}

            <div className="my-2 border-t border-border" />

            <div className="flex items-center justify-between gap-3 px-3 py-1">
              <span id="theme-label" className="text-[15px] font-medium">
                Aparência
              </span>
              <div
                role="radiogroup"
                aria-labelledby="theme-label"
                className="flex rounded-xl border border-border p-1"
              >
                {THEME_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    role="radio"
                    aria-checked={theme === value}
                    onClick={() => setTheme(value)}
                    className={cn(
                      'h-8 rounded-[9px] px-3 text-sm font-medium transition-colors',
                      theme === value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="empty:hidden px-3 py-1">
              <InstallPWAButton />
            </div>

            <button
              onClick={signOut}
              className="flex h-12 items-center gap-3 rounded-[10px] px-3 text-[15px] font-medium text-expense-strong transition-colors hover:bg-expense/10"
            >
              <LogOut className="size-5" />
              Sair
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
