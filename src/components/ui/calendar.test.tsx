import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '@/components/ui/calendar';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Calendar', () => {
  it('formats the day of each cell and the month names in pt-BR regardless of the browser locale', () => {
    const toLocaleDateString = vi.spyOn(Date.prototype, 'toLocaleDateString');
    const toLocaleString = vi.spyOn(Date.prototype, 'toLocaleString');

    render(<Calendar mode="single" month={new Date(2026, 8, 1)} captionLayout="dropdown" />);

    expect(toLocaleDateString).toHaveBeenCalledWith('pt-BR');
    expect(toLocaleString).toHaveBeenCalledWith('pt-BR', { month: 'short' });
  });
});
