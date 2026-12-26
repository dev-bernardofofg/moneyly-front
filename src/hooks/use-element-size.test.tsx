import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useElementSize } from './use-element-size';

let resize: (width: number, height: number) => void = () => {};
const disconnect = vi.fn();

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = (width, height) =>
          callback(
            [{ contentRect: { width, height } } as ResizeObserverEntry],
            {} as ResizeObserver
          );
      }
      observe() {}
      disconnect = disconnect;
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  disconnect.mockClear();
  resize = () => {};
});

const Probe = ({ visible = true }) => {
  const [ref, size] = useElementSize<HTMLDivElement>();
  return (
    <>
      <output>{size ? `${size.width}x${size.height}` : 'unknown'}</output>
      {visible && <div ref={ref} />}
    </>
  );
};

describe('useElementSize', () => {
  it('follows the size of an element that shows up after the first render', () => {
    const { rerender } = render(<Probe visible={false} />);
    rerender(<Probe />);
    expect(screen.getByRole('status')).toHaveTextContent('unknown');

    act(() => resize(520, 371));
    expect(screen.getByRole('status')).toHaveTextContent('520x371');

    act(() => resize(210, 150));
    expect(screen.getByRole('status')).toHaveTextContent('210x150');
  });

  it('keeps the last real size while the element is hidden', () => {
    render(<Probe />);

    act(() => resize(520, 371));
    act(() => resize(0, 0));

    expect(screen.getByRole('status')).toHaveTextContent('520x371');
  });

  it('stops observing when the element leaves', () => {
    const { rerender } = render(<Probe />);

    rerender(<Probe visible={false} />);

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('stays unknown where ResizeObserver does not exist', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    render(<Probe />);

    expect(screen.getByRole('status')).toHaveTextContent('unknown');
  });
});
