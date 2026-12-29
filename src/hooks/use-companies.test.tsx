import { BlockError } from '@/components/states/block-error';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCompanies } from './use-companies';

const api = vi.hoisted(() => ({ fetchCompanies: vi.fn() }));

// Consulta de verdade: o estado durante a nova tentativa é o do TanStack, não o de um mock.
vi.mock('@/api/generated/hooks/companies/companies', () => ({
  useGetCompanies: () =>
    useQuery({ queryKey: ['/companies'], queryFn: api.fetchCompanies, retry: false }),
}));

const Probe = () => {
  const { hasError, isRetrying, retry } = useCompanies();
  if (!hasError) return <p>sem erro</p>;
  return <BlockError message="Falhou." onRetry={retry} isRetrying={isRetrying} />;
};

afterEach(() => {
  cleanup();
  api.fetchCompanies.mockReset();
});

describe('useCompanies on retry', () => {
  it('keeps the alert and the focused button while the retry is in flight', async () => {
    let fail: (error: Error) => void = () => {};
    api.fetchCompanies.mockRejectedValueOnce(new Error('offline'));
    api.fetchCompanies.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        })
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Probe />
      </QueryClientProvider>
    );

    const button = await screen.findByRole('button', { name: 'Tentar de novo' });
    button.focus();
    fireEvent.click(button);

    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();

    fail(new Error('offline'));
    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'false'));
    expect(button).toHaveFocus();
  });
});
