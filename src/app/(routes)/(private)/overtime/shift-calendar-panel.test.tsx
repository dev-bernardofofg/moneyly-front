import type { IShiftDay, IShiftMonth } from '@/types/routes-overtime.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShiftCalendarPanel } from './shift-calendar-panel';

afterEach(cleanup);

const day = (dayNumber: number, changes: Partial<IShiftDay> = {}): IShiftDay => ({
  day: `2026-12-${String(dayNumber).padStart(2, '0')}`,
  dayNumber,
  minutes: 0,
  count: 0,
  level: 0,
  isToday: false,
  isFuture: false,
  ...changes,
});

const month: IShiftMonth = {
  leadingBlanks: 1,
  days: [
    day(4),
    day(10, { minutes: 135, count: 1, level: 1 }),
    day(29, { minutes: 390, count: 2, level: 3, isToday: true }),
    day(30, { isToday: false, isFuture: true }),
  ],
};

describe('ShiftCalendarPanel', () => {
  it('names each day with hours, count and today', () => {
    render(
      <ShiftCalendarPanel
        swapKey="2026-12"
        month={month}
        selectedDay="2026-12-29"
        onSelectDay={vi.fn()}
      />
    );

    const today = screen.getByRole('button', {
      name: '29 de dezembro: 6h 30min em 2 plantões, hoje',
    });
    expect(today).toHaveAttribute('aria-pressed', 'true');
    expect(today).toHaveClass('underline', 'font-bold');
    expect(today.querySelector('[data-many]')).not.toBeNull();

    const single = screen.getByRole('button', { name: '10 de dezembro: 2h 15min em 1 plantão' });
    expect(single).toHaveAttribute('aria-pressed', 'false');
    expect(single.querySelector('[data-many]')).toBeNull();
    expect(screen.getByRole('button', { name: '4 de dezembro: sem plantão' })).toHaveTextContent(
      '4'
    );
    expect(screen.getByText('Toque em um dia para ver ou registrar')).toBeInTheDocument();
    expect(screen.getByText('seg')).toBeInTheDocument();
  });

  it('keeps the blank cells before the first day, after the weekday row', () => {
    render(
      <ShiftCalendarPanel
        swapKey="2026-12"
        month={month}
        selectedDay="2026-12-29"
        onSelectDay={vi.fn()}
      />
    );

    const first = screen.getByRole('button', { name: '4 de dezembro: sem plantão' });
    const before: Element[] = [];
    for (let node = first.previousElementSibling; node; node = node.previousElementSibling) {
      before.push(node);
    }
    expect(before).toHaveLength(7 + month.leadingBlanks);
    expect(before[0]).toBeEmptyDOMElement();
  });

  it('keeps the rows low enough for six weeks', () => {
    render(
      <ShiftCalendarPanel
        swapKey="2026-12"
        month={month}
        selectedDay="2026-12-29"
        onSelectDay={vi.fn()}
      />
    );

    // jsdom não mede: a classe é o que garante as seis semanas na linha de 262px.
    const grid = screen.getByText('seg').parentElement;
    expect(grid).toHaveClass('auto-rows-[minmax(1.5rem,1fr)]');
  });

  it('explains the dot to screen readers', () => {
    render(
      <ShiftCalendarPanel
        swapKey="2026-12"
        month={month}
        selectedDay="2026-12-29"
        onSelectDay={vi.fn()}
      />
    );

    expect(screen.getByText('Ponto: 2 ou mais plantões no dia')).toHaveClass('sr-only');
    expect(screen.getByText('● 2 no dia')).toHaveAttribute('aria-hidden', 'true');
  });

  it('picks the clicked day, even a future one', () => {
    const onSelectDay = vi.fn();
    render(
      <ShiftCalendarPanel
        swapKey="2026-12"
        month={month}
        selectedDay="2026-12-29"
        onSelectDay={onSelectDay}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: '30 de dezembro: sem plantão' }));

    expect(onSelectDay).toHaveBeenCalledWith('2026-12-30');
  });
});
