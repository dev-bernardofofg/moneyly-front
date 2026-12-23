import { cleanup, render, screen } from '@testing-library/react';
import { MotionConfigContext } from 'framer-motion';
import { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Contexts } from './index';

vi.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock('nuqs/adapters/next/app', () => ({
  NuqsAdapter: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock('@/contexts/auth-provider', () => ({
  AuthProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock('@/contexts/period-provider', () => ({
  PeriodProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock('@/contexts/theme-provider', () => ({
  ThemeProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

afterEach(cleanup);

const ReducedMotionProbe = () => {
  const { reducedMotion } = useContext(MotionConfigContext);
  return <span data-testid="probe">{reducedMotion}</span>;
};

describe('Contexts', () => {
  it('follows the system reduced motion preference for every animation', () => {
    render(
      <Contexts>
        <ReducedMotionProbe />
      </Contexts>
    );

    expect(screen.getByTestId('probe')).toHaveTextContent('user');
  });
});
