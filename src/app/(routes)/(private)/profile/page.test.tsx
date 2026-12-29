import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProfilePage from './page';

const ana = {
  name: 'Ana Lima',
  email: 'ana@example.com',
  createdAt: '2026-03-10T15:00:00.000Z',
};

const mocks = vi.hoisted(() => ({ user: {} as Record<string, unknown> }));

vi.mock('@/contexts/auth-provider', () => ({
  useAuth: () => ({ user: mocks.user, signOut: vi.fn() }),
}));
vi.mock('@/contexts/push-provider', () => ({
  usePushNotifications: () => ({
    status: 'default',
    pending: null,
    isEnabled: false,
    isConfigured: true,
    enable: vi.fn(),
    disable: vi.fn(),
  }),
}));
vi.mock('@/contexts/pwa-install-provider', () => ({
  usePwaInstall: () => ({ state: 'unavailable', isInstalling: false, install: vi.fn() }),
}));
vi.mock('@/components/layout/header', () => ({ Header: () => null }));
vi.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => ({ open: true, isTablet: false }),
}));
// As consultas dos atalhos ficam no ar: a tela não pode depender delas.
vi.mock('@/lib/axios-instance', () => ({ customInstance: () => new Promise(() => {}) }));

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfilePage />
    </QueryClientProvider>
  );

const identity = () => screen.getByRole('region', { name: 'Ana Lima' });

beforeEach(() => {
  mocks.user = { ...ana };
});

afterEach(cleanup);

describe('ProfilePage', () => {
  it('shows who is signed in', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Ana Lima' })).toBeInTheDocument();
    expect(identity()).toHaveTextContent('ana@example.com');
    expect(identity()).toHaveTextContent('Membro desde mar. 2026');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('has no fixed period day fields', () => {
    renderPage();

    expect(screen.queryByText(/Dia de (início|fim)/)).not.toBeInTheDocument();
    expect(screen.queryByText('Configurações financeiras')).not.toBeInTheDocument();
  });

  it('shows the Google link only with googleId', () => {
    renderPage();
    expect(screen.queryByText('Google vinculado')).not.toBeInTheDocument();
    cleanup();

    mocks.user = { ...ana, googleId: 'google-1' };
    renderPage();
    expect(identity()).toHaveTextContent('Google vinculado');
  });

  it('drops the member line without createdAt', () => {
    mocks.user = { name: 'Ana Lima', email: 'ana@example.com' };

    renderPage();

    expect(screen.queryByText(/desde/)).not.toBeInTheDocument();
  });

  it('hides the initials from screen readers', () => {
    renderPage();

    expect(screen.getByText('AL').closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('orders identity, device, session and shortcuts', () => {
    renderPage();

    const blocks = [
      identity(),
      screen.getByRole('region', { name: 'Neste dispositivo' }),
      screen.getByRole('region', { name: 'Sessão' }),
      screen.getByRole('list', { name: 'Configurado em outras telas' }),
    ];
    blocks.slice(1).forEach((block, position) => {
      expect(blocks[position].compareDocumentPosition(block)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING
      );
    });
  });

  it('keeps the shortcuts outside the stretching grid', () => {
    renderPage();

    const grid = identity().parentElement as HTMLElement;
    expect(grid).toContainElement(screen.getByRole('region', { name: 'Neste dispositivo' }));
    expect(grid).toContainElement(screen.getByRole('region', { name: 'Sessão' }));
    expect(grid).not.toContainElement(
      screen.getByRole('list', { name: 'Configurado em outras telas' })
    );
  });
});
