import { panelInsights } from '../insights/insights.fixtures';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubChartSize } from '../accounts/money-flow-section.test-utils';
import { UndetailedPanel } from './undetailed-panel';

const { bills } = vi.hoisted(() => ({
  bills: {
    data: undefined as unknown,
    isError: false,
    isPending: true,
    fetchStatus: 'fetching',
  },
}));

vi.mock('@/api/generated/hooks/overview/overview', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetOverviewCardBills: () => bills,
}));

const { period } = panelInsights();

// Dados inventados.
const cardBill = (accountId: string, name: string, total: number) => ({
  accountId,
  name,
  total,
  closingDate: period.startDate,
  categories: [],
});

const answered = (...rows: ReturnType<typeof cardBill>[]) => {
  bills.data = { data: { bills: rows } };
  bills.isPending = false;
  bills.fetchStatus = 'idle';
};

const show = () =>
  render(<UndetailedPanel amount={90000} period={period} isStale={false} onKeep={vi.fn()} />);

const blocks = () =>
  screen
    .queryAllByRole('img')
    .map((block) => block.getAttribute('aria-label')!.replace(/\s/g, ' '));

beforeEach(() => {
  stubChartSize();
  Object.assign(bills, {
    data: undefined,
    isError: false,
    isPending: true,
    fetchStatus: 'fetching',
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('UndetailedPanel', () => {
  it('fades the old amount out before the new one on a period change', async () => {
    const { rerender } = show();

    rerender(
      <UndetailedPanel
        amount={50000}
        period={{ ...period, id: 'next' }}
        isStale={false}
        onKeep={vi.fn()}
      />
    );

    expect(screen.getByText(/900,00/, { selector: 'p' })).toBeInTheDocument();
    expect(await screen.findByText(/500,00/, { selector: 'p' })).toBeInTheDocument();
    expect(screen.queryByText(/900,00/, { selector: 'p' })).not.toBeInTheDocument();
  });

  it('splits the amount in one block per card, below the hint', () => {
    answered(cardBill('a', 'Cartão Azul', 60000), cardBill('b', 'Cartão Verde', 30000));
    show();

    expect(blocks()).toEqual(['Cartão Azul, R$ 600,00, 67%', 'Cartão Verde, R$ 300,00, 33%']);
    const hint = screen.getByText(/As compras desta fatura ainda não entraram/);
    const list = screen.getByRole('list', { name: 'Faturas sem as compras' });
    expect(hint.compareDocumentPosition(list)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('link', { name: 'Enviar a fatura' })).toBeInTheDocument();
  });

  it('shows one block with the whole amount when the parts do not add up', () => {
    answered(cardBill('a', 'Cartão Azul', 1000));
    show();

    expect(blocks()).toEqual(['Não detalhado, R$ 900,00, 100%']);
  });

  it.each([
    ['failed', { isError: true, isPending: false, fetchStatus: 'idle' }],
    ['paused without data', { fetchStatus: 'paused' }],
  ])('shows one block with the whole amount when the query %s', (_, state) => {
    Object.assign(bills, state);
    show();

    expect(blocks()).toEqual(['Não detalhado, R$ 900,00, 100%']);
  });

  it('holds the place of the blocks while the bills load', () => {
    show();

    expect(screen.getByLabelText('Carregando as faturas')).toBeInTheDocument();
    expect(blocks()).toEqual([]);
  });
});
