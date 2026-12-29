import type {
  ICommitment,
  IRecurringCalendarProps,
} from '@/types/routes-recurring-transactions.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCommitmentCalendar } from './recurring-calendar.helpers';
import { RecurringCalendar } from './recurring-calendar';

const today = '2026-12-07';
const from = '2026-12-05';
const through = '2027-01-04';

const commitment = (changes: Partial<ICommitment> = {}): ICommitment => ({
  id: 'item-a',
  type: 'expense',
  title: 'Item A',
  amount: 10000,
  categoryName: 'Contas',
  accountName: 'Principal',
  frequency: 'monthly',
  dayOfMonth: 10,
  dayOfWeek: null,
  startDay: '2026-12-10',
  nextDay: '2026-12-10',
  paidDay: null,
  paidOn: null,
  remaining: null,
  isActive: true,
  ...changes,
});

const onDay = (day: number, changes: Partial<ICommitment> = {}) => {
  const date = `2026-12-${String(day).padStart(2, '0')}`;
  return commitment({ dayOfMonth: day, startDay: date, nextDay: date, ...changes });
};

const paid = commitment({ paidDay: '2026-12-10', paidOn: '2026-12-08' });
const income = onDay(15, { id: 'item-b', type: 'income', title: 'Item B', amount: 500000 });
const later = onDay(20, { id: 'item-c', title: 'Item C', amount: 4500 });

const renderCalendar = (
  items: ICommitment[] = [paid, income, later],
  props: Partial<IRecurringCalendarProps> = {}
) => {
  const onSelectDay = vi.fn();
  const view = render(
    <RecurringCalendar
      weeks={buildCommitmentCalendar({ items, from, through, today })}
      from={from}
      through={through}
      selectedDay={null}
      highlightedId={null}
      nextIncomeDay={null}
      onSelectDay={onSelectDay}
      {...props}
    />
  );
  return { ...view, onSelectDay };
};

const dayButton = (name: RegExp) => screen.getByRole('button', { name });
const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ');
const nameOf = (name: RegExp) => dayButton(name).getAttribute('aria-label')!.replace(/\s+/g, ' ');

describe('RecurringCalendar', () => {
  afterEach(cleanup);

  it('titles the card with the period and labels the weekdays', () => {
    renderCalendar();

    expect(screen.getByRole('heading', { name: '5 dez a 4 jan' })).toBeTruthy();
    expect(screen.getByText('seg')).toBeTruthy();
    expect(screen.getByText('dom')).toBeTruthy();
  });

  it('makes a button only of the days with items', () => {
    renderCalendar();

    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('names the day with its items and marks the paid ones', () => {
    renderCalendar();

    const button = dayButton(/^10 de dezembro/);
    expect(button.getAttribute('aria-label')!.replace(/\s+/g, ' ')).toBe(
      '10 de dezembro: Item A R$ 100,00, paga'
    );
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(text(button)).toContain('✓');
    expect(text(button)).toContain('−100');
    expect(text(dayButton(/^15 de dezembro/))).toContain('+5.000');
    expect(text(dayButton(/^20 de dezembro/))).not.toContain('✓');
  });

  it('says that the money of an income day comes in', () => {
    renderCalendar();

    expect(nameOf(/^15 de dezembro/)).toBe('15 de dezembro: entra Item B R$ 5.000,00');
  });

  it('names every item and the totals of a day with more than one', () => {
    const salary = onDay(10, { id: 'item-b', type: 'income', title: 'Item B', amount: 500000 });
    const second = commitment({ id: 'd', title: 'Item D', amount: 4500 });
    renderCalendar([paid, second, salary]);

    expect(nameOf(/^10 de dezembro/)).toBe(
      '10 de dezembro: Item A R$ 100,00, paga; Item D R$ 45,00; entra Item B R$ 5.000,00; ' +
        'entra R$ 5.000,00; sai R$ 145,00'
    );
  });

  it('shows 3 category icons and the count of the rest, without ✓ for a partly paid day', () => {
    const others = ['d', 'e', 'f'].map((letter) =>
      commitment({ id: letter, title: `Item ${letter}` })
    );
    renderCalendar([paid, ...others]);

    const button = dayButton(/^10 de dezembro/);
    expect(button.querySelectorAll('svg')).toHaveLength(3);
    expect(text(button)).toContain('+1');
    expect(text(button)).toContain('−400');
    expect(text(button)).not.toContain('✓');
  });

  it('selects a day and clears it on the second click', () => {
    const { onSelectDay } = renderCalendar();
    fireEvent.click(dayButton(/^10 de dezembro/));
    expect(onSelectDay).toHaveBeenLastCalledWith('2026-12-10');
    cleanup();

    const selected = renderCalendar(undefined, { selectedDay: '2026-12-10' });
    const button = dayButton(/^10 de dezembro/);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);
    expect(selected.onSelectDay).toHaveBeenLastCalledWith(null);
  });

  it('shows what is still to be paid in the footer', () => {
    const { container } = renderCalendar();

    expect(text(container)).toContain('Ainda sai até 04/01R$ 45,00');
  });

  it('lists the names of the selected day in the footer', () => {
    const second = commitment({ id: 'd', title: 'Item D' });
    const unpaid = commitment({ title: 'Item A' });
    const { container } = renderCalendar([unpaid, second], { selectedDay: '2026-12-10' });

    expect(text(container)).toContain('10/12: Item A, Item D');
    expect(text(container)).not.toContain('Ainda sai');
  });

  it('marks the paid ones among the names of the selected day', () => {
    const second = commitment({ id: 'd', title: 'Item D' });
    const { container } = renderCalendar([paid, second], { selectedDay: '2026-12-10' });

    expect(text(container)).toContain('10/12: Item A ✓, paga, Item D');
    expect(container.querySelector('[aria-live] [aria-hidden]')!.textContent).toBe(' ✓');
  });

  it('shows the value on every width, abbreviated from ten thousand up', () => {
    renderCalendar([
      onDay(15, { type: 'income', amount: 15000000 }),
      onDay(20, { amount: 999900 }),
      onDay(22, { id: 'item-d', amount: 1234500 }),
      onDay(25, { id: 'item-e', amount: 98765432 }),
    ]);

    expect(text(dayButton(/^15 de dezembro/))).toContain('+150 mil');
    expect(text(dayButton(/^20 de dezembro/))).toContain('−9.999');
    expect(text(dayButton(/^22 de dezembro/))).toContain('−12,3 mil');
    // Acima de cem mil a casa decimal não cabe na célula.
    expect(text(dayButton(/^25 de dezembro/))).toContain('−988 mil');
    for (const button of screen.getAllByRole('button')) {
      expect(button.querySelector('.hidden')).toBeNull();
    }
  });

  it('says in the header when money comes in next', () => {
    renderCalendar(undefined, { nextIncomeDay: '2026-12-15' });

    expect(screen.getByText('recebe 15/12')).toBeTruthy();
  });

  it('says nothing about money coming in without an income', () => {
    renderCalendar();

    expect(screen.queryByText(/^recebe/)).toBeNull();
  });

  it('marks the days of the highlighted item with an outline', () => {
    renderCalendar(undefined, { highlightedId: 'item-c' });

    expect(dayButton(/^20 de dezembro/).className).toContain('outline-dashed');
    expect(dayButton(/^10 de dezembro/).className).not.toContain('outline-dashed');
  });

  it('marks today for assistive technology', () => {
    renderCalendar([onDay(7)]);

    expect(dayButton(/^7 de dezembro/).getAttribute('aria-current')).toBe('date');
  });

  it('keeps the today border on the selected day', () => {
    renderCalendar([onDay(7)], { selectedDay: '2026-12-07' });

    const button = dayButton(/^7 de dezembro/);
    expect(button.className).toContain('border-foreground');
    expect(button.className).not.toContain('border-primary-strong');
    expect(button.className).toContain('bg-primary-strong/14');
  });

  // jsdom não mede largura: o que dá para garantir é que o valor nunca vira reticências.
  it('never cuts a money value with an ellipsis', () => {
    renderCalendar([onDay(15, { type: 'income', amount: 1500000 }), later]);

    for (const day of [/^15 de dezembro/, /^20 de dezembro/]) {
      expect(dayButton(day).querySelector('.truncate')).toBeNull();
      expect(dayButton(day).className).not.toContain('sm:px-1');
    }
  });

  it('announces the whole footer when it changes', () => {
    const { container } = renderCalendar();

    expect(container.querySelector('[aria-live="polite"]')!.getAttribute('aria-atomic')).toBe(
      'true'
    );
  });

  it('goes back to what is still to be paid when the selected day has no item left', () => {
    const { container } = renderCalendar(undefined, { selectedDay: '2026-12-11' });

    expect(text(container)).toContain('Ainda sai até 04/01R$ 45,00');
  });
});
