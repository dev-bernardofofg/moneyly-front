import type { FinancialPeriodSummary } from '@/api/generated/types/FinancialPeriodSummary';
import { SidebarProvider } from '@/components/ui/sidebar';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Header } from './header';
import { PeriodNavigator } from './period-navigator';
import { PeriodRow } from './period-row';

const mocks = vi.hoisted(() => ({ periods: [] as unknown[] }));

vi.mock('@/hooks/use-periods', () => ({
  usePeriods: () => ({
    periods: mocks.periods,
    selectedPeriodId: 'novembro',
    onPeriodSelect: vi.fn(),
    loading: false,
  }),
}));
vi.mock('@/components/layout/period-actions', () => ({ PeriodActions: () => null }));
vi.mock('@/components/layout/period-overdue-banner', () => ({ PeriodOverdueBanner: () => null }));
vi.mock('@/components/notifications/notification-bell', () => ({ NotificationBell: () => null }));

const DESKTOP_WIDTH = window.innerWidth;

const period = (id: string, startDate: string, endDate: string): FinancialPeriodSummary => ({
  id,
  label: id,
  startDate,
  endDate,
  transactionCount: 0,
  isCurrent: false,
});

const periods = [
  period('outubro', '2026-10-05T03:00:00.000Z', '2026-11-05T03:00:00.000Z'),
  period('novembro', '2026-11-05T03:00:00.000Z', '2026-12-05T03:00:00.000Z'),
  period('dezembro', '2026-12-05T03:00:00.000Z', '2027-01-05T03:00:00.000Z'),
];

const controls = () => [
  screen.getByRole('button', { name: 'Período anterior' }),
  screen.getByRole('combobox'),
  screen.getByRole('button', { name: 'Próximo período' }),
];

mocks.periods = periods;

afterEach(() => {
  cleanup();
  window.innerWidth = DESKTOP_WIDTH;
});

describe('PeriodNavigator', () => {
  it('disables arrows and select', () => {
    render(
      <PeriodNavigator
        periods={periods}
        selectedPeriodId="novembro"
        onPeriodSelect={vi.fn()}
        disabled
      />
    );

    controls().forEach((control) => expect(control).toBeDisabled());
  });

  it('keeps arrows and select active by default', () => {
    render(
      <PeriodNavigator periods={periods} selectedPeriodId="novembro" onPeriodSelect={vi.fn()} />
    );

    controls().forEach((control) => expect(control).toBeEnabled());
  });
});

describe('disabled period in the page layout', () => {
  it('reaches the navigator in the header', () => {
    render(
      <SidebarProvider>
        <Header title="Transações" showPeriod periodDisabled />
      </SidebarProvider>
    );

    controls().forEach((control) => expect(control).toBeDisabled());
  });

  it('reaches the navigator in the phone row', () => {
    window.innerWidth = 375;
    render(<PeriodRow disabled />);

    controls().forEach((control) => expect(control).toBeDisabled());
  });
});
