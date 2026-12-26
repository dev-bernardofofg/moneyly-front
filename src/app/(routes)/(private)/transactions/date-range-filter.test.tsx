import type { IDateRangeFilterProps } from '@/types/routes-transactions.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DateRangeFilter } from './date-range-filter';
import { dateRangeLabel } from './date-range-filter.helpers';

const RANGE = { from: '2026-11-20', to: '2026-12-10' };
const DESKTOP_WIDTH = window.innerWidth;

const onChange = vi.fn<IDateRangeFilterProps['onChange']>();

const trigger = () => screen.getByRole('button', { name: /^(Escolher|Filtrar por) datas/ });

const clickDay = (day: string) => {
  const button = document.querySelector(`button[data-day="${day}"]`);
  if (!button) throw new Error(`Dia ${day} fora do calendário`);
  fireEvent.click(button);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-25T15:00:00Z');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  onChange.mockReset();
  window.innerWidth = DESKTOP_WIDTH;
});

describe('dateRangeLabel', () => {
  it('labels a range and a single day', () => {
    expect(dateRangeLabel(RANGE)).toBe('20/11/26 – 10/12/26');
    expect(dateRangeLabel({ from: '2026-11-20', to: '2026-11-20' })).toBe('20/11/26');
  });
});

describe('DateRangeFilter', () => {
  it('applies the range only after the second date', () => {
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());
    const dialog = screen.getByRole('dialog', { name: 'Escolher datas' });
    expect(dialog).toHaveAccessibleDescription('Escolha a data inicial');

    clickDay('20/11/2026');
    expect(onChange).not.toHaveBeenCalled();
    expect(dialog).toHaveAccessibleDescription('Escolha a data final');

    clickDay('10/12/2026');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(RANGE);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('accepts a single day', () => {
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());

    clickDay('20/11/2026');
    clickDay('20/11/2026');

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ from: '2026-11-20', to: '2026-11-20' });
  });

  it('orders dates picked backwards', () => {
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());

    clickDay('10/12/2026');
    clickDay('20/11/2026');

    expect(onChange).toHaveBeenCalledExactlyOnceWith(RANGE);
  });

  it('drops a half picked range when closed', () => {
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());
    clickDay('20/11/2026');

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(trigger());

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Escolha a data inicial')).toBeInTheDocument();
  });

  it('starts over when reopened with an active range', () => {
    render(<DateRangeFilter value={RANGE} onChange={onChange} />);
    fireEvent.click(trigger());

    clickDay('25/11/2026');
    expect(onChange).not.toHaveBeenCalled();
    clickDay('28/11/2026');

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ from: '2026-11-25', to: '2026-11-28' });
  });

  it('starts over when the active range is the clicked day', () => {
    render(
      <DateRangeFilter value={{ from: '2026-11-20', to: '2026-11-20' }} onChange={onChange} />
    );
    fireEvent.click(trigger());

    clickDay('20/11/2026');
    expect(screen.getByText('Escolha a data final')).toBeInTheDocument();
    clickDay('10/12/2026');

    expect(onChange).toHaveBeenCalledExactlyOnceWith(RANGE);
  });

  it('clears the range and moves focus to the date button', () => {
    render(<DateRangeFilter value={RANGE} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Limpar datas' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(trigger()).toHaveFocus();
  });

  it('has nothing to clear without a range', () => {
    render(<DateRangeFilter onChange={onChange} />);

    expect(trigger()).toHaveAccessibleName('Escolher datas');
    expect(screen.queryByRole('button', { name: 'Limpar datas' })).not.toBeInTheDocument();
  });

  it('shows two months on a computer and one on a tablet', () => {
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());
    expect(screen.getAllByRole('grid')).toHaveLength(2);
    cleanup();

    window.innerWidth = 800;
    render(<DateRangeFilter onChange={onChange} />);
    fireEvent.click(trigger());
    expect(screen.getAllByRole('grid')).toHaveLength(1);
  });
});

describe('DateRangeFilter on a phone', () => {
  beforeEach(() => {
    window.innerWidth = 375;
  });

  it('opens a sheet that says which date to pick and closes after the second one', () => {
    render(<DateRangeFilter value={RANGE} onChange={onChange} />);
    fireEvent.click(trigger());

    const sheet = screen.getByRole('dialog');
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
    expect(sheet).toHaveAccessibleName('Escolher datas');
    expect(sheet).toHaveAccessibleDescription('Escolha a data inicial');
    expect(screen.getAllByRole('grid')).toHaveLength(1);

    clickDay('25/11/2026');
    expect(sheet).toHaveAccessibleDescription('Escolha a data final');
    clickDay('28/11/2026');

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ from: '2026-11-25', to: '2026-11-28' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('clears the range and moves focus to the date button', () => {
    render(<DateRangeFilter value={RANGE} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Limpar datas' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(trigger()).toHaveFocus();
  });
});
