import { act, cleanup, createEvent, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFileDrop } from './use-file-drop';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const file = (name: string) => new File(['x'], name);

const transferOf = (files: File[]) => ({ types: ['Files'], items: files, files });

const TEXT_TRANSFER = { types: ['text/plain'], items: [{}], files: [] };

const appendChild = () => {
  const child = document.createElement('div');
  document.body.appendChild(child);
  return child;
};

const renderDrop = (enabled = true) => {
  const onFiles = vi.fn();
  const view = renderHook((props) => useFileDrop(props), {
    initialProps: { enabled, onFiles },
  });
  return { ...view, onFiles };
};

describe('useFileDrop', () => {
  const files = [file('a.ofx'), file('b.pdf')];
  const dataTransfer = transferOf(files);

  it('keeps the count while the pointer moves between children', () => {
    const child = appendChild();
    const { result } = renderDrop();
    expect(result.current).toBeNull();

    fireEvent.dragEnter(document.body, { dataTransfer });
    fireEvent.dragEnter(child, { dataTransfer });
    fireEvent.dragLeave(document.body, { dataTransfer });
    expect(result.current).toBe(2);

    fireEvent.dragLeave(child, { dataTransfer });
    expect(result.current).toBeNull();
  });

  it('does not get stuck when the element under the pointer is removed', () => {
    const child = appendChild();
    const { result } = renderDrop();

    fireEvent.dragEnter(document.body, { dataTransfer });
    fireEvent.dragEnter(child, { dataTransfer });
    act(() => child.remove());
    fireEvent.dragLeave(document.body, { dataTransfer });

    expect(result.current).toBeNull();
  });

  it('ignores the exit of an element that never entered', () => {
    const child = appendChild();
    const { result } = renderDrop();
    fireEvent.dragEnter(document.body, { dataTransfer });

    fireEvent.dragLeave(child, { dataTransfer });
    expect(result.current).toBe(2);

    fireEvent.dragLeave(document.body, { dataTransfer });
    expect(result.current).toBeNull();
  });

  it('delivers the dropped files, clears the count and stops the browser', () => {
    const { result, onFiles } = renderDrop();
    fireEvent.dragEnter(window, { dataTransfer });

    const over = createEvent.dragOver(window, { dataTransfer });
    fireEvent(window, over);
    const drop = createEvent.drop(window, { dataTransfer });
    fireEvent(window, drop);

    expect(over.defaultPrevented).toBe(true);
    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).toHaveBeenCalledExactlyOnceWith(files);
    expect(result.current).toBeNull();
  });

  it('counts but does not deliver while disabled, and still stops the browser', () => {
    const { result, onFiles } = renderDrop(false);
    fireEvent.dragEnter(window, { dataTransfer });
    expect(result.current).toBe(2);

    const over = createEvent.dragOver(window, { dataTransfer });
    fireEvent(window, over);
    const drop = createEvent.drop(window, { dataTransfer });
    fireEvent(window, drop);

    expect(over.defaultPrevented).toBe(true);
    expect(drop.defaultPrevented).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it('ignores dragged text or links', () => {
    const { result, onFiles } = renderDrop();
    fireEvent.dragEnter(window, { dataTransfer: TEXT_TRANSFER });
    const drop = createEvent.drop(window, { dataTransfer: TEXT_TRANSFER });
    fireEvent(window, drop);

    expect(drop.defaultPrevented).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it('uses the latest props without losing the entered elements', () => {
    const child = appendChild();
    const { result, rerender, onFiles } = renderDrop();
    fireEvent.dragEnter(document.body, { dataTransfer });

    const latest = vi.fn();
    rerender({ enabled: true, onFiles: latest });
    fireEvent.dragEnter(child, { dataTransfer });
    fireEvent.dragLeave(document.body, { dataTransfer });
    expect(result.current).toBe(2);
    fireEvent.drop(child, { dataTransfer });

    expect(latest).toHaveBeenCalledExactlyOnceWith(files);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('removes the listeners on unmount', () => {
    const { unmount, onFiles } = renderDrop();
    unmount();

    const drop = createEvent.drop(window, { dataTransfer });
    fireEvent(window, drop);

    expect(drop.defaultPrevented).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();
  });
});
