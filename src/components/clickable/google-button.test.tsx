import type { GoogleLoginProps } from '@react-oauth/google';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GoogleAuthButton } from './google-button';

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }: Pick<GoogleLoginProps, 'onSuccess'>) => (
    <button type="button" onClick={() => onSuccess({ credential: 'id-token' })}>
      Botão do Google
    </button>
  ),
}));

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
});

afterEach(cleanup);

describe('GoogleAuthButton', () => {
  it('hands the credential of the visible Google button to onSuccess', () => {
    const onSuccess = vi.fn();
    render(<GoogleAuthButton onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'Botão do Google' }));

    expect(onSuccess).toHaveBeenCalledWith('id-token');
  });

  it('blocks the Google button while the sign-in is running', () => {
    render(<GoogleAuthButton onSuccess={vi.fn()} isLoading />);

    expect(screen.getByText('Botão do Google').closest('[inert]')).not.toBeNull();
  });
});
