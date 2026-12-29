import type { ICommitmentTotals } from '@/types/routes-recurring-transactions.type';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RecurringGauge } from './recurring-gauge';

const totals = (changes: Partial<ICommitmentTotals> = {}): ICommitmentTotals => ({
  income: 500000,
  expense: 200000,
  left: 300000,
  pct: 40,
  ...changes,
});

const renderGauge = (changes: Partial<ICommitmentTotals> = {}) =>
  render(<RecurringGauge totals={totals(changes)} />);

const filledTicks = (container: HTMLElement) =>
  container.querySelectorAll('line[data-filled="true"]').length;

const text = (container: HTMLElement) => container.textContent!.replace(/\s+/g, ' ');

describe('RecurringGauge', () => {
  afterEach(cleanup);

  it('states the committed share and the monthly amounts in text', () => {
    const { container } = renderGauge();

    expect(screen.getByRole('heading', { name: 'Fixo por mês' })).toBeTruthy();
    expect(text(container)).toContain('40% da renda fixa comprometida');
    expect(text(container)).toContain('R$ 2.000,00');
    expect(text(container)).toContain('Entra R$ 5.000,00');
    expect(text(container)).toContain('Sobra R$ 3.000,00');
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(filledTicks(container)).toBe(18);
  });

  it('asks for the salary when nothing comes in', () => {
    const { container } = renderGauge({ income: 0, left: -200000, pct: null });

    expect(screen.getByText('—')).toBeTruthy();
    expect(screen.getByText('Cadastre o salário')).toBeTruthy();
    expect(text(container)).toContain('R$ 2.000,00');
    expect(text(container)).not.toMatch(/Sobra|Falta|Entra/);
    expect(filledTicks(container)).toBe(0);
  });

  it('fills the whole arc and shows what is missing above 100%', () => {
    const { container } = renderGauge({ expense: 650000, left: -150000, pct: 130 });

    expect(text(container)).toContain('130% da renda fixa comprometida');
    expect(text(container)).toContain('Falta R$ 1.500,00');
    expect(text(container)).not.toContain('Sobra');
    expect(filledTicks(container)).toBe(container.querySelectorAll('line').length);
  });
});
