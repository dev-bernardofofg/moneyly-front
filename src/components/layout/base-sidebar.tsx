'use client';

import { useAuth } from '@/contexts/auth-provider';
import { FN_UTILS_STRING } from '@/lib/string';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sidebar, useSidebar } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ChevronUp, LogOut, Moon, Sun, User } from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { Logo } from '@/components/elements/logo';
import { InstallPWAButton } from '@/components/layout/install-pwa-button';
import { NAV_GROUPS, PROFILE_NAV_ITEM } from '@/components/layout/navigation';
import type { ISidebarItemProps } from '@/types/components-layout.type';

const SidebarItem = ({ Icon, href, title, rail = false }: ISidebarItemProps) => {
  const pathname = usePathname();
  const active = pathname === href;

  const link = (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      aria-label={rail ? title : undefined}
      className={cn(
        'relative flex items-center rounded-[10px] text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
        rail ? 'size-11 justify-center' : 'h-10 gap-3 px-3',
        active && 'bg-muted font-semibold text-foreground'
      )}
    >
      {active && (
        <span
          aria-hidden
          className={cn(
            'absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary',
            rail ? '-left-4' : '-left-3.5'
          )}
        />
      )}
      <Icon className={cn('size-5 shrink-0', active && 'text-primary-strong')} />
      {!rail && <span className="truncate">{title}</span>}
    </Link>
  );

  if (!rail) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{title}</TooltipContent>
    </Tooltip>
  );
};

export const BaseSidebar = () => {
  const { setTheme, resolvedTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { isTablet: rail } = useSidebar();
  const pathname = usePathname();
  const isDark = resolvedTheme === 'dark';
  const profileActive = pathname === PROFILE_NAV_ITEM.href;
  const userCardRef = useRef<HTMLButtonElement>(null);

  const keepFocus = () => {
    const focused = document.activeElement;
    // O botão de instalar pode ainda estar na tela, desabilitado, quando isto roda.
    if (focused && focused !== document.body && !focused.matches(':disabled')) return;
    userCardRef.current?.focus();
  };

  const userCard = (
    <button
      ref={userCardRef}
      type="button"
      aria-label={rail ? user?.name : undefined}
      className={cn(
        'flex items-center rounded-xl border border-border text-left transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted',
        rail ? 'size-12 justify-center' : 'w-full gap-3 p-2',
        profileActive && 'border-primary bg-muted'
      )}
    >
      <Avatar className="size-9 rounded-full">
        <AvatarFallback className="rounded-full bg-highlight font-semibold text-primary-strong">
          {FN_UTILS_STRING.avatarUser(user?.name || '')}
        </AvatarFallback>
      </Avatar>
      {!rail && (
        <>
          <div className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-sm font-medium">{user?.name}</span>
            <span className="truncate text-xs text-muted-foreground">Perfil e conta</span>
          </div>
          <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
        </>
      )}
    </button>
  );

  return (
    <Sidebar>
      <div className={cn('flex h-full flex-col', rail ? 'items-center px-4 py-4' : 'px-4 py-4')}>
        <div className={cn(!rail && 'px-3')}>
          <Logo size={32} fullName={!rail} href animate={false} />
        </div>

        <nav
          aria-label="Principal"
          className={cn(
            'mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto',
            rail && 'items-center'
          )}
        >
          {NAV_GROUPS.map(({ label, items }, index) => (
            <div
              key={label}
              className={cn(index > 0 && (rail ? 'mt-3 border-t border-border pt-3' : 'mt-5'))}
            >
              {!rail && (
                <p className="mb-2 px-3 text-xs font-medium text-muted-foreground">{label}</p>
              )}
              <ul className="flex flex-col gap-0.5" aria-label={label}>
                {items.map(({ href, icon, label: itemLabel }) => (
                  <li key={href}>
                    <SidebarItem Icon={icon} href={href} title={itemLabel} rail={rail} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={cn('mt-4 flex flex-col gap-3', rail && 'items-center')}>
          <InstallPWAButton rail={rail} onInstallEnd={keepFocus} />
          <DropdownMenu>
            {rail ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>{userCard}</DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="right">{user?.name}</TooltipContent>
              </Tooltip>
            ) : (
              <DropdownMenuTrigger asChild>{userCard}</DropdownMenuTrigger>
            )}
            <DropdownMenuContent
              className="w-[204px] min-w-0 rounded-xl p-1 shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
              side="top"
              align={rail ? 'start' : 'end'}
              sideOffset={8}
            >
              <DropdownMenuItem asChild>
                <Link
                  href={PROFILE_NAV_ITEM.href}
                  className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3"
                >
                  <User className="size-[18px]" />
                  <span>{PROFILE_NAV_ITEM.label}</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3"
              >
                {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
                <span>{isDark ? 'Modo claro' : 'Modo escuro'}</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={signOut}
                className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-expense-strong focus:text-expense-strong"
              >
                <LogOut className="size-[18px]" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Sidebar>
  );
};
