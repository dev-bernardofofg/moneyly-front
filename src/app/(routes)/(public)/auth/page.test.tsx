import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AuthPage from './page';

const { mutation } = vi.hoisted(() => ({
  mutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams('tab=register'),
}));
vi.mock('@/contexts/auth-provider', () => ({ useAuth: () => ({ setAuth: vi.fn() }) }));
vi.mock('@/contexts', () => ({ queryClient: { prefetchQuery: vi.fn() } }));
vi.mock('@/api/generated/hooks/auth/auth', () => ({
  usePostAuthGoogle: mutation,
  usePostAuthSignIn: mutation,
}));
vi.mock('@/api/generated/hooks/overview/overview', () => ({
  getGetOverviewDashboardQueryKey: () => [],
  getOverviewDashboard: vi.fn(),
}));
vi.mock('@/components/clickable/google-button', () => ({ GoogleAuthButton: () => null }));
vi.mock('@/app/(routes)/(public)/auth/auth-brand-panel', () => ({ AuthBrandPanel: () => null }));
vi.mock('@/components/elements/logo', () => ({ Logo: () => null }));

afterEach(cleanup);

describe('AuthPage', () => {
  it('offers only sign-in, even when opened from an old register link', () => {
    render(<AuthPage />);

    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.queryByText('Criar conta')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('does not claim end-to-end encryption', () => {
    render(<AuthPage />);

    expect(screen.queryByText(/ponta a ponta/i)).not.toBeInTheDocument();
    expect(screen.getByText('Conexão protegida por HTTPS.')).toBeInTheDocument();
  });
});
