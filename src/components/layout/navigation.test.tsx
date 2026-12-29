import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@/components/ui/sidebar';
import { BaseSidebar } from './base-sidebar';
import { BottomNav } from './bottom-nav';
import { BOTTOM_NAV_ITEMS, MORE_NAV_ITEMS, NAV_GROUPS } from './navigation';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next-themes', () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: 'light', theme: 'light' }),
}));
vi.mock('@/contexts/auth-provider', () => ({
  useAuth: () => ({ user: { name: 'Ana', email: 'ana@example.com' }, signOut: vi.fn() }),
}));
vi.mock('@/components/layout/install-pwa-button', () => ({ InstallPWAButton: () => null }));

afterEach(cleanup);

describe('navegação', () => {
  it('agrupa a sidebar por intenção e mantém a barra inferior no ritual do dia a dia', () => {
    expect(NAV_GROUPS.map((group) => group.label)).toEqual([
      'Visão geral',
      'Movimentação',
      'Cadastros',
    ]);
    expect(NAV_GROUPS.map((group) => group.items.map((item) => item.label))).toEqual([
      ['Início', 'Gastos', 'Faturas'],
      ['Check-in', 'Transações', 'Recorrentes', 'Horas extras'],
      ['Contas e cartões', 'Categorias'],
    ]);
    expect(BOTTOM_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Início',
      'Check-in',
      'Transações',
      'Horas extras',
    ]);
    expect(MORE_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Gastos',
      'Faturas',
      'Recorrentes',
      'Contas e cartões',
      'Categorias',
      'Perfil',
    ]);
  });

  it('sidebar mostra os três grupos, o card do usuário e não lista o Perfil', () => {
    render(
      <SidebarProvider>
        <BaseSidebar />
      </SidebarProvider>
    );

    for (const { label, items } of NAV_GROUPS) {
      expect(screen.getByText(label)).toBeInTheDocument();
      for (const item of items) {
        expect(screen.getByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
      }
    }
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Perfil e conta')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Perfil' })).not.toBeInTheDocument();
    expect(screen.queryByText('Planejamento')).not.toBeInTheDocument();
  });

  it('barra inferior mostra os itens principais e o botão Mais', () => {
    render(<BottomNav />);

    for (const { label } of BOTTOM_NAV_ITEMS) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('Mais')).toBeInTheDocument();
    expect(screen.queryByText('Planejamento')).not.toBeInTheDocument();
  });

  it('botão Mais anuncia o diálogo e o estado aberto', () => {
    render(<BottomNav />);
    const more = screen.getByRole('button', { name: 'Mais' });

    expect(more).toHaveAttribute('aria-haspopup', 'dialog');
    expect(more).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(more);

    expect(screen.getByRole('button', { name: 'Mais', hidden: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('folha Mais tem a escolha de aparência, com o tema atual marcado', () => {
    render(<BottomNav />);

    fireEvent.click(screen.getByRole('button', { name: 'Mais' }));

    const group = screen.getByRole('radiogroup', { name: 'Aparência' });
    for (const name of ['Claro', 'Escuro', 'Auto']) {
      expect(within(group).getByRole('radio', { name })).toBeInTheDocument();
    }
    expect(within(group).getByRole('radio', { name: 'Claro' })).toBeChecked();
  });
});
