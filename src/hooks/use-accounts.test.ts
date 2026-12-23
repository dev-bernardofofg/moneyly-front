import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAccounts } from './use-accounts';

vi.mock('@/api/generated/hooks/accounts/accounts', () => ({
  useGetAccounts: () => ({
    isLoading: false,
    isError: false,
    data: {
      data: [
        { id: 'conta', name: 'Inter', type: 'checking', isDefault: true },
        { id: 'cartao', name: 'Nubank', type: 'credit_card', isDefault: false },
        { id: 'caixinha', name: 'Reserva', type: 'savings', isDefault: false },
      ],
    },
  }),
}));

describe('useAccounts', () => {
  it('lists every account in the filters', () => {
    const { result } = renderHook(() => useAccounts());

    expect(result.current.options.map((option) => option.value)).toEqual([
      'conta',
      'cartao',
      'caixinha',
    ]);
  });

  it('leaves savings out of the accounts a transaction can be posted to', () => {
    const { result } = renderHook(() => useAccounts());

    expect(result.current.postableOptions).toEqual([
      { label: 'Inter', value: 'conta' },
      { label: 'Nubank (cartão)', value: 'cartao' },
    ]);
  });
});
