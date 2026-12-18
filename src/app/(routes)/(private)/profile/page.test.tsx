import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProfilePage from './page';

vi.mock('@/contexts/auth-provider', () => ({
  useAuth: () => ({ user: { name: 'Ana', email: 'ana@example.com' }, updateUser: vi.fn() }),
}));
vi.mock('@/components/layout/header', () => ({ Header: () => null }));
vi.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => ({ open: true, isTablet: false }),
}));

afterEach(cleanup);

describe('ProfilePage', () => {
  it('has no fixed period day fields', () => {
    render(<ProfilePage />);

    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana');
    expect(screen.queryByText(/Dia de (início|fim)/)).not.toBeInTheDocument();
    expect(screen.queryByText('Configurações financeiras')).not.toBeInTheDocument();
  });
});
