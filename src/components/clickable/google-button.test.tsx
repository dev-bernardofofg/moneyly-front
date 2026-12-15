import type { GoogleLoginProps } from '@react-oauth/google';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleAuthButton } from './google-button';

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }: Pick<GoogleLoginProps, 'onSuccess'>) => (
    <button type="button" onClick={() => onSuccess({ credential: 'id-token' })}>
      Botão do Google
    </button>
  ),
}));

afterEach(cleanup);

describe('GoogleAuthButton', () => {
  it('delivers the click to the Google button itself, not to a proxy', () => {
    const onSuccess = vi.fn();
    render(<GoogleAuthButton onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'Botão do Google' }));

    expect(onSuccess).toHaveBeenCalledWith('id-token');
    expect(screen.queryByRole('button', { name: 'Continuar com Google' })).toBeNull();
  });

  it('blocks the Google button while the sign-in is running', () => {
    render(<GoogleAuthButton onSuccess={vi.fn()} isLoading />);

    expect(screen.getByText('Botão do Google').closest('[inert]')).not.toBeNull();
  });
});
