import { cleanup, render } from '@testing-library/react';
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
