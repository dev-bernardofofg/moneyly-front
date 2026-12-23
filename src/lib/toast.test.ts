import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { toastError } from './toast';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

describe('toastError', () => {
  it('keeps an error on screen for 8 seconds', () => {
    toastError('Falhou');

    expect(toast.error).toHaveBeenCalledWith('Falhou', { duration: 8000 });
  });

  it('keeps the options of the caller', () => {
    toastError('Falhou', { description: 'detalhe' });

    expect(toast.error).toHaveBeenCalledWith('Falhou', { duration: 8000, description: 'detalhe' });
  });
});
