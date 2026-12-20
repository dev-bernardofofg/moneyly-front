import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OvertimeMonthNavigator } from './overtime-month-navigator';

afterEach(cleanup);

describe('OvertimeMonthNavigator', () => {
  it('shows the label of the month in a polite live region', () => {
    render(<OvertimeMonthNavigator monthYear={{ month: 12, year: 2026 }} onChange={vi.fn()} />);

    const label = screen.getByText('Dezembro de 2026');
    expect(label).toHaveAttribute('aria-live', 'polite');
  });

  it('asks for the next month, crossing the year', () => {
    const onChange = vi.fn();
    render(<OvertimeMonthNavigator monthYear={{ month: 12, year: 2026 }} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));

    expect(onChange).toHaveBeenCalledWith({ month: 1, year: 2027 });
  });

  it('asks for the previous month, crossing the year', () => {
    const onChange = vi.fn();
    render(<OvertimeMonthNavigator monthYear={{ month: 1, year: 2027 }} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));

    expect(onChange).toHaveBeenCalledWith({ month: 12, year: 2026 });
  });
});
