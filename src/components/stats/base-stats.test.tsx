import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { Clock } from 'lucide-react';
import { afterEach, describe, expect, it } from 'vitest';
import { BaseStats } from './base-stats';

afterEach(cleanup);

describe('BaseStats panel', () => {
  it.each(['default', 'destructive', 'neutral'] as const)(
    'paints the %s metric with glass',
    (variant) => {
      const { container } = render(
        <BaseStats name="Saldo" value={1} Icon={Clock} variant={variant} />
      );

      expect(container.firstElementChild).toHaveClass('glass');
      expect(container.firstElementChild).not.toHaveClass('bg-card');
    }
  );

  it.each(['highlight', 'secondary'] as const)('keeps the %s metric solid', (variant) => {
    const { container } = render(
      <BaseStats name="Saldo" value={1} Icon={Clock} variant={variant} />
    );

    expect(container.firstElementChild).not.toHaveClass('glass');
    expect(container.firstElementChild).toHaveClass(`bg-${variant}`, 'border');
  });
});

describe('BaseStats loading', () => {
  const stats = (loading: boolean, value: number | string = 'pronto') => (
    <BaseStats name="Saldo" value={value} Icon={Clock} loading={loading} />
  );
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('shows the value when a new load ends together with the exit of the old one', async () => {
    const { container, rerender } = render(stats(false));
    await act(() => sleep(300));
    rerender(stats(true));

    // O act segura os renders: o fim da saída do valor e o fim da carga caem no mesmo.
    await act(async () => {
      await sleep(300);
      rerender(stats(false, 'novo'));
    });

    await waitFor(() => expect(screen.getByText('novo')).not.toHaveAttribute('inert'));
    expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();
  });

  it('shows the skeleton while loading, then the value', async () => {
    const { container, rerender } = render(stats(true));
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();

    rerender(stats(false));

    expect(await screen.findByText('pronto')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();
  });
});
