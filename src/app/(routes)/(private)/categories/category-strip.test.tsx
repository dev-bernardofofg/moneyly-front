import type { ICategorySegment, ICategoryStripProps } from '@/types/routes-categories.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CategoryStrip } from './category-strip';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const stubWidth = (width: number) =>
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        const entry = { contentRect: { width, height: 52 } } as ResizeObserverEntry;
        this.callback([entry], {} as ResizeObserver);
      }
      disconnect() {}
    }
  );

const segments: ICategorySegment[] = [
  { id: 'home', name: 'Moradia', amount: 24000, kind: 'category', sharePct: 24 },
  { id: 'hidden', name: 'Ocultas', amount: 33000, kind: 'hidden', sharePct: 33 },
  { id: 'undetailed', name: 'Não detalhado', amount: 43000, kind: 'undetailed', sharePct: 43 },
];

const show = (extra: Partial<ICategoryStripProps> = {}) => {
  const onSelect = vi.fn();
  render(
    <CategoryStrip
      summary={{ spent: 100000, earned: 0 }}
      segments={segments}
      selectedId="home"
      periodId="p12"
      isLoading={false}
      onSelect={onSelect}
      {...extra}
    />
  );
  return { onSelect };
};

describe('CategoryStrip', () => {
  it('reads the bar as one sentence and keeps the segments out of the tab order', () => {
    stubWidth(200);
    const { onSelect } = show();

    expect(screen.getByText('Moradia 24%, Ocultas 33%, não detalhado 43%')).toBeInTheDocument();
    const moradia = screen.getByTitle(/^Moradia/);
    expect(moradia).toHaveAttribute('tabindex', '-1');
    expect(moradia.closest('[aria-hidden="true"]')).not.toBeNull();
    fireEvent.click(moradia);
    expect(onSelect).toHaveBeenCalledWith('home');
    fireEvent.click(screen.getByTitle(/^Não detalhado/));
    expect(onSelect).toHaveBeenCalledWith('undetailed');
    expect(screen.getByTitle(/^Ocultas/).closest('button')).toBeNull();
  });

  it.each([
    [20, false, false],
    [40, true, false],
    [80, true, true],
  ])('shows icon and share by the measured width of %ipx', (width, hasIcon, hasShare) => {
    stubWidth(width);
    show();

    const moradia = screen.getByTitle(/^Moradia/);
    expect(moradia.querySelector('svg') !== null).toBe(hasIcon);
    expect(moradia.textContent === '24%').toBe(hasShare);
  });

  it.each([
    [160, '43% não detalhado'],
    [100, '43%'],
  ])('writes on the striped segment of %ipx', (width, text) => {
    stubWidth(width);
    show();

    expect(screen.getByTitle(/^Não detalhado/).textContent).toBe(text);
  });

  it('shows the dashed track when nothing was spent', () => {
    show({ summary: { spent: 0, earned: 0 }, segments: [] });

    expect(screen.getByText('Nada saiu neste período')).toBeInTheDocument();
  });

  it('shows dashes and no bar without values', () => {
    show({ summary: null, segments: [] });

    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.queryByText('Nada saiu neste período')).not.toBeInTheDocument();
  });
});
