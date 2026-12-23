import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIsScrollable } from './use-is-scrollable';

let notify: () => void = () => {};

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const Probe = () => {
  const [ref, scrollable] = useIsScrollable<HTMLDivElement>();
  return <div ref={ref} data-testid="box" data-scrollable={String(scrollable)} />;
};

const setWidths = (element: HTMLElement, scrollWidth: number, clientWidth: number) => {
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: clientWidth });
};

describe('useIsScrollable', () => {
  it('turns true when the content is wider than the box and false again when it fits', () => {
    render(<Probe />);
    const box = screen.getByTestId('box');
    expect(box).toHaveAttribute('data-scrollable', 'false');

    setWidths(box, 800, 300);
    act(() => notify());
    expect(box).toHaveAttribute('data-scrollable', 'true');

    setWidths(box, 300, 300);
    act(() => notify());
    expect(box).toHaveAttribute('data-scrollable', 'false');
  });
});
