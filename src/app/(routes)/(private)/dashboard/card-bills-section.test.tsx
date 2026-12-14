import type { CardBills } from '@/api/generated/types/CardBills';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { CardBillsTestWrapperProps } from '@/types/routes-dashboard.type';
import { afterEach, describe, expect, it } from 'vitest';
import { billSegments, buildCategoryColors } from './card-bills.helpers';
import { CardBillsSection } from './card-bills-section';

const category = (id: string, name: string, amount: number) => ({ categoryId: id, name, amount });

const DATA: CardBills = {
  periodId: '11111111-1111-1111-1111-111111111111',
  mode: 'period',
  total: 100000,
  bills: [
    {
      accountId: 'inter',
      name: 'Cartão Inter',
      closingDay: 25,
      dueDay: 5,
      dueDate: '2026-10-05T03:00:00.000Z',
      payment: null,
      lastPaid: null,
      limit: { total: 500000, used: 120000, available: 380000 },
      total: 70000,
      projected: 0,
      informed: null,
      categories: [
        category('ride', 'Transporte', 40000),
        category('food', 'Alimentação', 20000),
        category('a', 'A', 4000),
        category('b', 'B', 3000),
        category('c', 'C', 2000),
        category('d', 'D', 1000),
      ],
    },
    {
      accountId: 'nubank',
      name: 'Cartão Nubank',
      closingDay: 3,
      dueDay: 10,
      dueDate: '2026-10-10T03:00:00.000Z',
      payment: { paidAt: '2026-10-09T12:00:00.000Z', source: 'import' },
      lastPaid: null,
      limit: null,
      total: 30000,
      projected: 0,
      informed: null,
      categories: [category('food', 'Alimentação', 30000)],
    },
  ],
};

const wrapper = ({ children }: CardBillsTestWrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>
    <TooltipProvider>{children}</TooltipProvider>
  </QueryClientProvider>
);

afterEach(cleanup);

const INFORMED_AT = '2026-12-13T03:00:00.000Z';

const onlyBill = (overrides: Partial<CardBills['bills'][number]>): CardBills => ({
  ...DATA,
  bills: [{ ...DATA.bills[0]!, ...overrides }],
});

const INFORMED = onlyBill({
  total: 100000,
  informed: { amount: 100000, informedAt: INFORMED_AT },
  categories: [category('food', 'Alimentação', 30000)],
});

const interCard = () => screen.getByText('Cartão Inter').closest('li')!;

describe('card bills helpers', () => {
  it('adds the amount without detail when the bill is above its categories', () => {
    const bill = INFORMED.bills[0]!;
    const segments = billSegments(bill, buildCategoryColors(INFORMED.bills));

    expect(segments.map((s) => [s.name, s.amount])).toEqual([
      ['Alimentação', 30000],
      ['Sem detalhe', 70000],
    ]);
    expect(segments.at(-1)!.color).not.toBe('var(--series-other)');
  });

  it('colors a category the same way in every card', () => {
    const colors = buildCategoryColors(DATA.bills);
    const inter = billSegments(DATA.bills[0]!, colors);
    const nubank = billSegments(DATA.bills[1]!, colors);

    expect(nubank[0]!.color).toBe(inter.find((s) => s.key === 'food')!.color);
  });

  it('folds categories beyond the top five into Outras', () => {
    const segments = billSegments(DATA.bills[0]!, buildCategoryColors(DATA.bills));

    expect(segments.map((s) => s.name)).toEqual([
      'Transporte',
      'Alimentação',
      'A',
      'B',
      'C',
      'Outras',
    ]);
    expect(segments.at(-1)).toMatchObject({ amount: 1000, color: 'var(--series-other)' });
  });
});

describe('CardBillsSection', () => {
  it('shows the period total and each card with its category amounts', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    expect(screen.getByText('R$ 1.000,00')).toBeInTheDocument();
    const inter = screen.getByText('Cartão Inter').closest('li')!;
    expect(within(inter).getByText('vence 05/10')).toBeInTheDocument();
    expect(within(inter).getByText('R$ 700,00')).toBeInTheDocument();
    expect(within(inter).getByText('Transporte')).toBeInTheDocument();
    expect(within(inter).getByText('R$ 400,00')).toBeInTheDocument();
  });

  it('shows whether each bill is paid', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    const inter = screen.getByText('Cartão Inter').closest('li')!;
    expect(within(inter).getByText('Pendente')).toBeInTheDocument();
    expect(within(inter).getByRole('button', { name: 'Marcar como paga' })).toBeInTheDocument();
    const nubank = screen.getByText('Cartão Nubank').closest('li')!;
    expect(within(nubank).getByText('Paga (extrato)')).toBeInTheDocument();
  });

  it('shows the available limit only for cards with a limit', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    const inter = screen.getByText('Cartão Inter').closest('li')!;
    expect(within(inter).getByRole('meter', { name: 'Limite usado' })).toHaveAttribute(
      'aria-valuenow',
      '120000'
    );
    expect(within(inter).getByText(/disponível de R\$ 5\.000,00/)).toBeInTheDocument();
    const nubank = screen.getByText('Cartão Nubank').closest('li')!;
    expect(within(nubank).queryByRole('meter')).not.toBeInTheDocument();
  });

  it('invites to register a card when there is none', () => {
    render(
      <CardBillsSection data={{ ...DATA, total: 0, bills: [] }} loading={false} error={false} />,
      { wrapper }
    );

    expect(screen.getByRole('link', { name: 'Cadastre um cartão' })).toHaveAttribute(
      'href',
      '/accounts'
    );
  });

  it('shows a safe message on error', () => {
    render(<CardBillsSection loading={false} error />, { wrapper });

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as faturas');
  });

  it('shows the informed difference as an amount without detail', () => {
    render(<CardBillsSection data={INFORMED} loading={false} error={false} />, { wrapper });

    const card = within(interCard());
    expect(card.getByText('Sem detalhe')).toBeInTheDocument();
    expect(card.getByText('R$ 700,00')).toBeInTheDocument();
    expect(card.getByRole('img')).toHaveAccessibleName(/Sem detalhe R\$\s700,00/);
  });

  it('keeps the known purchases when they exceed the informed amount', () => {
    const data = onlyBill({ informed: { amount: 50000, informedAt: INFORMED_AT } });
    render(<CardBillsSection data={data} loading={false} error={false} />, { wrapper });

    expect(screen.queryByText('Sem detalhe')).not.toBeInTheDocument();
  });

  it('tells how much of the bill is made of projected installments', () => {
    const data = onlyBill({ projected: 20000 });
    render(<CardBillsSection data={data} loading={false} error={false} />, { wrapper });

    expect(
      within(interCard()).getByText('inclui R$ 200,00 em parcelas previstas')
    ).toBeInTheDocument();
  });

  it('says nothing about installments when there are none', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    expect(screen.queryByText(/parcelas previstas/)).not.toBeInTheDocument();
  });

  it('names the section after the open bills on the current period', () => {
    render(<CardBillsSection data={{ ...DATA, mode: 'open' }} loading={false} error={false} />, {
      wrapper,
    });

    expect(screen.getByText('Faturas abertas')).toBeInTheDocument();
    expect(screen.getByText('Total a pagar')).toBeInTheDocument();
  });

  it('keeps the period wording for a past period', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    expect(screen.getByText('Faturas do período')).toBeInTheDocument();
    expect(screen.getByText('Total que vence neste período')).toBeInTheDocument();
  });

  it('shows the full due date of each bill', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    expect(screen.getByText('vence 05/10')).toBeInTheDocument();
    expect(screen.getByText('vence 10/10')).toBeInTheDocument();
  });

  it('shows only the due day when the period has no due date for the card', () => {
    render(<CardBillsSection data={onlyBill({ dueDate: null })} loading={false} error={false} />, {
      wrapper,
    });

    expect(screen.getByText('vence dia 5')).toBeInTheDocument();
  });

  it('falls back to the period wording when the API sends neither mode nor lastPaid', () => {
    const bills = DATA.bills.map(({ lastPaid: _lastPaid, ...bill }) => bill);
    const legacy = { periodId: DATA.periodId, total: DATA.total, bills } as CardBills;
    render(<CardBillsSection data={legacy} loading={false} error={false} />, { wrapper });

    expect(screen.getByText('Faturas do período')).toBeInTheDocument();
    expect(screen.getByText('Total que vence neste período')).toBeInTheDocument();
    expect(screen.queryByText(/Última paga:/)).not.toBeInTheDocument();
  });

  it('uses a neutral title while there is no data', () => {
    render(<CardBillsSection loading error={false} />, { wrapper });

    expect(screen.getByText('Faturas')).toBeInTheDocument();
  });

  it('shows the last paid bill only on the card the API sends one for', () => {
    const [first, second] = DATA.bills;
    const lastPaid = {
      dueDate: '2026-09-05T03:00:00.000Z',
      total: 30000,
      payment: { paidAt: '2026-09-04T12:00:00.000Z', source: 'manual' as const },
    };
    const data: CardBills = { ...DATA, mode: 'open', bills: [{ ...first!, lastPaid }, second!] };
    render(<CardBillsSection data={data} loading={false} error={false} />, { wrapper });

    expect(screen.getAllByText(/Última paga:/)).toHaveLength(1);
    expect(within(interCard()).getByText(/Última paga: 05\/09/)).toBeInTheDocument();
    expect(
      within(interCard()).getByRole('button', {
        name: 'Desfazer pagamento da fatura de 05/09 do Cartão Inter',
      })
    ).toBeInTheDocument();
  });

  it('links to the history of the bills', () => {
    render(<CardBillsSection data={DATA} loading={false} error={false} />, { wrapper });

    expect(screen.getByRole('link', { name: 'Ver histórico' })).toHaveAttribute(
      'href',
      '/card-bills'
    );
  });
});
