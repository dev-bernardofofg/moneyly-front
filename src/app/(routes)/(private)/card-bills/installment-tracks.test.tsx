import type { HistoryInstallmentItem } from '@/types/routes-card-bills.type';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InstallmentTracks } from './installment-tracks';

const item = (
  title: string,
  count: number,
  cells: [number, string][],
  amount: number,
  remaining = amount
): HistoryInstallmentItem => ({
  title,
  amount,
  count,
  remaining,
  installments: cells.map(([number, dueDate]) => ({
    number,
    dueDate,
    projected: false,
    amount,
  })),
});

const lg = item(
  'LG',
  5,
  [
    [1, '2026-12-07'],
    [2, '2027-01-07'],
  ],
  52944,
  211776
);
const finishedPurchase = item(
  'TV',
  2,
  [
    [1, '2026-11-07'],
    [2, '2026-12-07'],
  ],
  1000,
  0
);

const slots = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="installment"]')].map((slot) =>
    slot.getAttribute('data-state')
  );

afterEach(cleanup);

describe('InstallmentTracks', () => {
  it('shows how far each purchase is and when it ends', () => {
    render(<InstallmentTracks items={[lg, finishedPurchase]} owedDue="2027-01-07" />);

    expect(screen.getByRole('heading', { name: 'Parcelas em andamento' })).toBeInTheDocument();
    expect(screen.getByText(/2 de 5 · termina em abr\/27/)).toBeInTheDocument();
    expect(screen.getByText(/faltam R\$\s?2\.117,76/)).toBeInTheDocument();
    expect(screen.getByText('R$ 529,44 por mês')).toBeInTheDocument();
    expect(screen.getByText('Ver 1 concluída')).toBeInTheDocument();
  });

  it('draws one mark per installment: paid, on the owed bill and left', () => {
    const { container } = render(<InstallmentTracks items={[lg]} owedDue="2027-01-07" />);

    expect(slots(container)).toEqual(['done', 'current', 'left', 'left', 'left']);
  });

  it('keeps the finished purchases collapsed', () => {
    render(<InstallmentTracks items={[lg, finishedPurchase]} owedDue="2027-01-07" />);

    const details = screen.getByText('Ver 1 concluída').closest('details')!;
    expect(details).not.toHaveAttribute('open');
    expect(within(details).getByText('TV')).toBeInTheDocument();
    expect(
      within(details).getByText(/2x de R\$\s?10,00 · terminou em dez\/26/)
    ).toBeInTheDocument();
  });

  it('counts the finished purchases in the plural', () => {
    render(<InstallmentTracks items={[finishedPurchase, finishedPurchase]} owedDue="2027-01-07" />);

    expect(screen.getByText('Ver 2 concluídas')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma compra parcelada em andamento.')).toBeInTheDocument();
    expect(screen.queryByText(/faltam/)).not.toBeInTheDocument();
  });

  it('uses one bar above twelve installments', () => {
    const { container } = render(
      <InstallmentTracks
        items={[item('Notebook', 24, [[2, '2027-01-07']], 100)]}
        owedDue="2027-01-07"
      />
    );

    const bar = screen.getByRole('progressbar', { name: 'Notebook' });
    expect(bar).toHaveAttribute('aria-valuenow', '4');
    expect(bar).toHaveAttribute('aria-valuetext', expect.stringMatching(/^2 de 24 · /));
    expect(slots(container)).toEqual([]);
  });

  it('still draws the marks with exactly twelve installments', () => {
    const { container } = render(
      <InstallmentTracks
        items={[item('Sofá', 12, [[2, '2027-01-07']], 100)]}
        owedDue="2027-01-07"
      />
    );

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(slots(container)).toHaveLength(12);
  });

  it('says how many are paid when nothing falls on the owed bill', () => {
    const { container } = render(
      <InstallmentTracks
        items={[item('Cama', 10, [[4, '2027-03-07']], 100)]}
        owedDue="2027-01-07"
      />
    );

    expect(screen.getByText(/^3 de 10 pagas · termina em set\/27$/)).toBeInTheDocument();
    expect(slots(container)).not.toContain('current');
  });

  it('says a purchase charged in full is still to be paid', () => {
    const unpaid = item(
      'TV',
      2,
      [
        [1, '2026-11-07'],
        [2, '2026-12-07'],
      ],
      1000
    );
    render(<InstallmentTracks items={[unpaid]} owedDue="2027-01-07" />);

    expect(screen.getByText('todas cobradas, falta pagar')).toBeInTheDocument();
  });

  it('tells how to get projected installments when the card has none', () => {
    render(<InstallmentTracks items={[]} owedDue="2027-01-07" />);

    expect(screen.getByText('Nenhuma compra parcelada neste cartão.')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Parcelas previstas aparecem depois de importar uma fatura em PDF deste cartão.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/concluída/)).not.toBeInTheDocument();
  });
});
