import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@/components/ui/sidebar';
import { PwaInstallProvider } from '@/contexts/pwa-install-provider';
import { BaseSidebar } from './base-sidebar';

vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));
vi.mock('next-themes', () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: 'light' }),
}));
vi.mock('@/contexts/auth-provider', () => ({
  useAuth: () => ({ user: { name: 'Ana', email: 'ana@example.com' }, signOut: vi.fn() }),
}));

afterEach(cleanup);

const renderSidebar = () => {
  render(
    <PwaInstallProvider>
      <SidebarProvider>
        <BaseSidebar />
      </SidebarProvider>
    </PwaInstallProvider>
  );
  act(() => {
    window.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt'), {
        prompt: vi.fn().mockResolvedValue(undefined),
        userChoice: Promise.resolve({ outcome: 'dismissed' }),
      })
    );
  });
  return screen.getByRole('button', { name: 'Instalar app' });
};

const userCard = () => screen.getByRole('button', { name: /Perfil e conta/ });

describe('BaseSidebar', () => {
  it('leva o foco ao cartão do usuário quando o botão de instalar some', async () => {
    const button = renderSidebar();
    button.focus();

    await act(async () => {
      fireEvent.click(button);
    });

    expect(button).not.toBeInTheDocument();
    expect(userCard()).toHaveFocus();
  });

  it('não tira o foco de onde a pessoa já está', async () => {
    const button = renderSidebar();
    const link = screen.getByRole('link', { name: 'Início' });

    await act(async () => {
      fireEvent.click(button);
      link.focus();
    });

    expect(link).toHaveFocus();
  });
});
