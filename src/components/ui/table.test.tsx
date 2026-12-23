import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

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

const renderTable = () =>
  render(
    <Table aria-label="Parcelas">
      <TableBody>
        <TableRow>
          <TableCell>1</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );

const container = () => screen.getByRole('table').parentElement as HTMLElement;

describe('Table scroll container', () => {
  it('is not a tab stop while the table fits', () => {
    renderTable();

    expect(container()).not.toHaveAttribute('tabindex');
  });

  it('becomes a named region reachable by keyboard when the table overflows', () => {
    renderTable();
    Object.defineProperty(container(), 'scrollWidth', { configurable: true, value: 900 });
    Object.defineProperty(container(), 'clientWidth', { configurable: true, value: 320 });

    act(() => notify());

    expect(container()).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('region', { name: 'Parcelas' })).toBe(container());
  });
});
