import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChartContainer, type ChartConfig } from './chart';
import { ChartLegendContent } from './legend';

afterEach(cleanup);

const CONFIG: ChartConfig = {
  current: { label: 'Atual', colors: { light: ['#4D6B00'], dark: ['#C6F432'] } },
};

const PAYLOAD = [
  { value: 'current', dataKey: 'current', type: 'square' as const },
  { value: 'extra', dataKey: 'extra', type: 'square' as const },
];

const renderLegend = (props: { isClickable?: boolean; onSelectChange?: () => void }) =>
  render(
    <ChartContainer config={CONFIG}>
      <ChartLegendContent payload={PAYLOAD} selected={null} {...props} />
    </ChartContainer>
  );

describe('ChartLegendContent', () => {
  it('filters the series from the keyboard when it is clickable', () => {
    const onSelectChange = vi.fn();
    renderLegend({ isClickable: true, onSelectChange });

    const item = screen.getByRole('button', { name: 'Atual' });
    expect(item).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(item);

    expect(onSelectChange).toHaveBeenCalledWith('current');
  });

  it('is not interactive when it is not clickable', () => {
    renderLegend({});

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('falls back to the series value when the config has no label', () => {
    renderLegend({});

    expect(screen.getByText('extra')).toBeInTheDocument();
  });
});
