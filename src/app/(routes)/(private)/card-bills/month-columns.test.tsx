import type { HistoryBill } from '@/types/routes-card-bills.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthColumns } from './month-columns';

const bill = (dueDate: string, overrides: Partial<HistoryBill>): HistoryBill => ({
  dueDate,
  status: 'closed',
  total: 0,
  installments: 0,
  other: 0,
  informed: null,
  payment: null,
  projected: 0,
  categories: [],
  ...overrides,
});

const bills = [
  bill('2026-12-07T03:00:00.000Z', {
    total: 728523,
    payment: { paidAt: '2026-12-09T12:00:00.000Z', source: 'manual' },
  }),
  bill('2027-01-07T03:00:00.000Z', { status: 'open', total: 95934 }),
  bill('2027-02-07T03:00:00.000Z', { status: 'projected', total: 95934 }),
];
const onChange = vi.fn();

const columns = () => (
  <MonthColumns bills={bills} owedDue="2027-01-07" value={bills[0]!.dueDate} onChange={onChange} />
);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  onChange.mockClear();
});

describe('MonthColumns', () => {
  it('names each month in full', () => {
    render(columns());

    expect(
      screen.getByRole('button', { name: /Fatura de dezembro de 2026, R\$\s?7\.285,23, paga/ })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: /Fatura de janeiro de 2027, .*, a pagar/ })
    ).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /fevereiro de 2027, .*, prevista/ })).toBeVisible();
  });

  it('shows the short amount and the month', () => {
    render(columns());

    expect(screen.getByText('7,3 mil')).toBeInTheDocument();
    expect(screen.getAllByText('959')).toHaveLength(2);
  });

  it('gives the bill that was clicked', () => {
    render(columns());

    fireEvent.click(screen.getByRole('button', { name: /fevereiro/ }));

    expect(onChange).toHaveBeenCalledWith('2027-02-07T03:00:00.000Z');
  });

  it('brings the chosen column into view without moving the page', () => {
    const scrolled = vi.fn();
    const intoView = vi.fn();
    Element.prototype.scrollIntoView = intoView;
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(50);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(scrolled);

    render(columns());

    expect(scrolled).toHaveBeenCalledWith(375);
    expect(intoView).not.toHaveBeenCalled();
  });
});
