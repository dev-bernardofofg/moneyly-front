import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PeriodProvider, usePeriod } from './period-provider';

const STORAGE_KEY = 'moneyly_selected_period';

const period = (id: string, isCurrent: boolean): FinancialPeriodSummary => ({
  id,
  label: id,
  startDate: '2026-12-05T03:00:00.000Z',
  endDate: '2027-01-05T03:00:00.000Z',
  transactionCount: 0,
  isCurrent,
});

const Consumer = () => {
  const { selectedPeriodId, setPeriods } = usePeriod();

  return (
    <>
      <output>{selectedPeriodId}</output>
      <button type="button" onClick={() => setPeriods([period('antigo', false)])}>
        sem atual
      </button>
      <button
        type="button"
        onClick={() => setPeriods([period('antigo', false), period('aberto', true)])}
      >
        carregar
      </button>
    </>
  );
};

const renderProvider = () =>
  render(
    <PeriodProvider>
      <Consumer />
    </PeriodProvider>
  );

const load = (name = 'carregar') => fireEvent.click(screen.getByRole('button', { name }));
const selected = () => screen.getByRole('status').textContent;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('PeriodProvider', () => {
  it('uses the current period when the stored one no longer exists', () => {
    localStorage.setItem(STORAGE_KEY, 'apagado');
    renderProvider();

    load();

    expect(selected()).toBe('aberto');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('apagado');
  });

  it('keeps the stored period while it is in the list', () => {
    localStorage.setItem(STORAGE_KEY, 'antigo');
    renderProvider();

    load();

    expect(selected()).toBe('antigo');
  });

  it('follows the current period until the user picks one', () => {
    renderProvider();

    load();

    expect(selected()).toBe('aberto');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('takes the first period of the list when none is current', () => {
    renderProvider();

    load('sem atual');

    expect(selected()).toBe('antigo');
  });
});
