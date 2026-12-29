import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IMonthData } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthColumnsPanel } from './month-columns-panel';

afterEach(cleanup);

const record = (id: string, hoursWorked: string, amount: number): OvertimeRecord => ({
  id,
  userId: 'user-1',
  companyId: 'farol',
  description: null,
  startTime: '2026-12-02T12:00:00.000Z',
  endTime: '2026-12-02T16:00:00.000Z',
  hoursWorked,
  hourlyRateSnapshot: 3500,
  amount,
  month: 12,
  year: 2026,
  transactionId: null,
  createdAt: '2026-12-02T16:00:00.000Z',
  updatedAt: '2026-12-02T16:00:00.000Z',
  company: { id: 'farol', name: 'Estúdio Farol' },
});

const history: IMonthData[] = [
  { monthYear: { month: 10, year: 2026 }, records: [] },
  { monthYear: { month: 11, year: 2026 }, records: [record('a', '99.00', 346500)] },
  { monthYear: { month: 12, year: 2026 }, records: [record('b', '49.50', 173250)] },
];

const renderPanel = (onSelect = vi.fn()) =>
  render(
    <MonthColumnsPanel
      history={history}
      viewed={{ month: 12, year: 2026 }}
      average={{ minutes: 2595, months: 2 }}
      onSelect={onSelect}
    />
  );

describe('MonthColumnsPanel', () => {
  it('names each column with month, hours and amount', () => {
    renderPanel();

    const viewed = screen.getByRole('button', {
      name: /^Dezembro de 2026: 49h 30min, R\$\s1\.732,50$/,
    });
    const empty = screen.getByRole('button', { name: /^Outubro de 2026: 0h, R\$\s0,00$/ });
    expect(viewed).toHaveAttribute('aria-pressed', 'true');
    expect(viewed).toHaveTextContent('49h30dez');
    expect(empty).toHaveAttribute('aria-pressed', 'false');
    expect(empty).toHaveTextContent('–out');
    expect(screen.getByText('média 43h15')).toBeInTheDocument();
  });

  it('sizes the bars against the biggest month of the window', () => {
    renderPanel();

    const bars = screen.getAllByTestId('month-bar');
    expect(bars.map((bar) => bar.style.height)).toEqual(['0%', '82%', '41%']);
    expect(bars[1]).toHaveClass('bg-primary-strong/34', 'motion-reduce:transition-none');
    expect(bars[2]).toHaveClass('bg-primary-strong');
  });

  it('has no average title without an average', () => {
    render(
      <MonthColumnsPanel
        history={history}
        viewed={{ month: 12, year: 2026 }}
        average={null}
        onSelect={vi.fn()}
      />
    );

    expect(screen.queryByText(/média/)).not.toBeInTheDocument();
  });

  it('selects the month of a column', () => {
    const onSelect = vi.fn();
    renderPanel(onSelect);

    fireEvent.click(screen.getByRole('button', { name: /^Novembro de 2026/ }));

    expect(onSelect).toHaveBeenCalledWith({ month: 11, year: 2026 });
  });
});
