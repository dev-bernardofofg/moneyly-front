import type { ImportPreviewItem } from '@/types/routes-check-in.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckInSalary } from './check-in-salary';

afterEach(cleanup);

const item = (externalId: string, amount: number): ImportPreviewItem => ({
  externalId,
  type: 'income',
  amount,
  date: '2026-12-04T03:00:00.000Z',
  title: 'Pix recebido: TEAM',
  status: 'new',
  duplicateOf: null,
  transferOf: null,
  savingsAccountId: null,
  suggestedCategoryId: null,
  suggestionSource: 'fallback',
  salaryOf: {
    recurringTransactionId: '77777777-7777-7777-7777-777777777777',
    occurrenceDate: '2026-12-06T03:00:00.000Z',
    periodStart: '2026-12-05T03:00:00.000Z',
    periodEnd: '2027-01-05T03:00:00.000Z',
  },
  salarySuggested: true,
});

const rows = [
  { fileId: 'a', item: item('pix', 944000), checked: true },
  { fileId: 'a', item: item('extra', 61727), checked: false },
];

describe('CheckInSalary', () => {
  it('shows each income with its date and amount, marked or not', () => {
    render(<CheckInSalary rows={rows} disabled={false} onChange={vi.fn()} />);

    expect(
      screen.getByRole('checkbox', { name: /Pix recebido: TEAM · 04\/12 · R\$\s?9\.440,00/ })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: /Pix recebido: TEAM · 04\/12 · R\$\s?617,27/ })
    ).not.toBeChecked();
  });

  it('tells in which period a marked income counts', () => {
    render(<CheckInSalary rows={rows} disabled={false} onChange={vi.fn()} />);

    expect(screen.getAllByText('conta no período de 05/12 a 05/01')).toHaveLength(1);
  });

  it('reports the income the user marks or unmarks', () => {
    const onChange = vi.fn();
    render(<CheckInSalary rows={rows} disabled={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole('checkbox', { name: /617,27/ }));

    expect(onChange).toHaveBeenCalledWith('a', 'extra', true);
  });
});
