import { SidebarProvider } from '@/components/ui/sidebar';
import type { IHeaderProps } from '@/types/components-layout.type';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Header } from './header';

vi.mock('@/components/notifications/notification-bell', () => ({ NotificationBell: () => null }));
vi.mock('@/components/layout/period-navigator-wrapper', () => ({
  PeriodNavigatorWrapper: () => <div>seletor de período</div>,
}));
vi.mock('@/components/layout/period-overdue-banner', () => ({
  PeriodOverdueBanner: () => <div>aviso de atraso</div>,
}));
vi.mock('@/components/elements/logo', () => ({ Logo: () => null }));

const desktopWidth = window.innerWidth;

const slot = <button>navegador próprio</button>;

afterEach(() => {
  cleanup();
  window.innerWidth = desktopWidth;
});

const renderAt = (width: number, props: Partial<IHeaderProps>) => {
  window.innerWidth = width;
  render(
    <SidebarProvider>
      <Header title="Tela" {...props} />
    </SidebarProvider>
  );
  return within(screen.getByRole('banner'));
};

describe('Header', () => {
  it.each([1280, 800])('shows its own navigator at %ipx, without the overdue warning', (width) => {
    const header = renderAt(width, { navigatorSlot: slot });

    expect(header.getByRole('button', { name: 'navegador próprio' })).toBeInTheDocument();
    expect(screen.queryByText('seletor de período')).not.toBeInTheDocument();
    expect(screen.queryByText('aviso de atraso')).not.toBeInTheDocument();
  });

  it('leaves its own navigator to the body on phones', () => {
    renderAt(390, { navigatorSlot: slot });

    expect(screen.queryByRole('button', { name: 'navegador próprio' })).not.toBeInTheDocument();
  });

  it('keeps showing the period selector with its warning', () => {
    const header = renderAt(1280, { showPeriod: true });

    expect(header.getByText('seletor de período')).toBeInTheDocument();
    expect(screen.getByText('aviso de atraso')).toBeInTheDocument();
  });
});
