'use client';

import { useAuth } from '@/contexts/auth-provider';
import { cn } from '@/lib/utils';
import { ChevronRight, LogOut, Moon, MoreHorizontal } from 'lucide-react';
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
        className="fixed bottom-0 left-0 right-0 z-40 flex h-[68px] items-center border-t border-border bg-card tablet:hidden"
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
        <SheetContent side="bottom" className="rounded-t-[20px] px-5 pb-7 pt-2.5 [&>button]:hidden">
          <div className="mx-auto h-1 w-10 rounded-full bg-border" aria-hidden />
          <SheetHeader className="mb-1 mt-4 text-left">
            <SheetTitle>Mais opções</SheetTitle>
            <SheetDescription className="sr-only">Outras telas, aparência e conta</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col">
            {MORE_NAV_ITEMS.map(({ href, icon: Icon, label }) => (
              <button
                key={href}
                onClick={() => {
                  router.push(href);
                  setMoreOpen(false);
                }}
                className="flex h-14 items-center gap-3.5 border-t border-border text-left text-base font-medium text-foreground transition-colors"
              >
                <span className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-muted">
                  <Icon className={cn('size-5', pathname === href && 'text-primary-strong')} />
                </span>
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-[18px] text-muted-foreground" aria-hidden />
              </button>
            ))}

            <div className="flex h-16 items-center gap-3.5 border-t border-border">
              <span className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-muted">
                <Moon className="size-5" aria-hidden />
              </span>
              <span id="theme-label" className="flex-1 text-base font-medium">
                Aparência
              </span>
              <div
                role="radiogroup"
                aria-labelledby="theme-label"
                className="flex rounded-xl border border-border bg-background p-[3px]"
              >
                {THEME_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    role="radio"
                    aria-checked={theme === value}
                    onClick={() => setTheme(value)}
                    className={cn(
                      'h-8 rounded-[9px] px-3 text-sm transition-colors',
                      theme === value
                        ? 'bg-muted font-semibold text-foreground'
                        : 'font-medium text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="empty:hidden border-t border-border">
              <InstallPWAButton row />
            </div>

            <button
              onClick={signOut}
              className="flex h-14 items-center gap-3.5 border-t border-border text-left text-base font-medium text-expense-strong transition-colors"
            >
              <span className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-muted">
                <LogOut className="size-5" aria-hidden />
              </span>
              Sair
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
