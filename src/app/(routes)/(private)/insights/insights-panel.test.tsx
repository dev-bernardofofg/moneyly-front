import type { FinancialInsights } from '@/api/generated/types/FinancialInsights';
import type { IPanelScreenProps } from '@/types/routes-insights.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InsightsPanel } from './insights-panel';
import { historyCategory, panelInsights } from './insights.fixtures';
import { buildRiver } from './river.helpers';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

// Só o HTTP é falso: erro, pausa e cache são os do TanStack.
vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

const places = [
  { name: 'Loja Modelo', amount: 6000, count: 12 },
  { name: 'Posto', amount: 2000, count: 1 },
];

const bill = (name: string, total: number, detailed: number, closingDate: string) => ({
  accountId: name,
  name,
  total,
  closingDate,
  categories: [{ categoryId: 'food', name: 'Alimentação', amount: detailed }],
});

const INSIDE = '2026-11-20T03:00:00.000Z';
const bills = [
  bill('Cartão A', 9000, 4000, INSIDE),
  bill('Cartão B', 3000, 3000, INSIDE),
  // Fatura ainda devida que fecha fora do período escolhido.
  bill('Cartão C', 7000, 0, '2026-12-05T03:00:00.000Z'),
];

const answer = async (config: AxiosRequestConfig) => {
  if (config.url === '/overview/card-bills') return { data: { bills } };
  return { data: places };
};

const requestsTo = (url: string) =>
  mocks.request.mock.calls
    .map(([config]) => config as AxiosRequestConfig)
    .filter((config) => config.url === url);

let client: QueryClient;

const Screen = ({ insights, initial = null }: IPanelScreenProps) => {
  const [categoryId, setCategoryId] = useState(initial);
  const river = buildRiver({ insights, maxPeriods: 6, firstPeriodId: null });
  return (
    <QueryClientProvider client={client}>
      <button type="button" onClick={() => setCategoryId('transport')}>
        legenda
      </button>
      <button type="button" onClick={() => setCategoryId(null)}>
        limpar
      </button>
      <InsightsPanel
        insights={insights}
        river={river}
        categoryId={categoryId}
        onSelect={setCategoryId}
        onOpenEntries={() => {}}
      />
    </QueryClientProvider>
  );
};

const panel = () => screen.getByRole('complementary', { name: 'Detalhes dos gastos' });
const inPanel = () => within(panel());
// O formatador separa "R$" do número com espaço que não quebra.
const textOf = () => panel().textContent!.replaceAll('\u00a0', ' ');
const row = (name: string) => inPanel().getByRole('button', { name: new RegExp(name) });
const back = () => inPanel().findByRole('button', { name: 'Voltar' });
const announcement = () => panel().querySelector('[aria-live]')!;
const press = (element: HTMLElement) => {
  element.focus();
  fireEvent.click(element);
};

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.resetAllMocks();
});

describe('InsightsPanel summary', () => {
  it('shows what changed, with the direction in words', () => {
    render(<Screen insights={panelInsights()} />);

    expect(inPanel().getByRole('heading', { name: 'O que mais mudou' })).toBeInTheDocument();
    expect(textOf()).toContain('+ R$ 100,00');
    expect(textOf()).toContain('11% vs. outubro');
    expect(row('Alimentação')).toHaveTextContent('subiu');
    expect(row('Lazer')).toHaveTextContent('caiu');
    expect(announcement()).toBeEmptyDOMElement();
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('shows where the money went without comparison', () => {
    render(<Screen insights={panelInsights({ selected: { isOpen: true } })} />);

    expect(inPanel().getByRole('heading', { name: 'Para onde foi' })).toBeInTheDocument();
    expect(textOf()).toContain('R$ 1.000,00');
    expect(textOf()).toContain('em andamento');
    expect(row('Alimentação')).not.toHaveTextContent('subiu');
  });

  it('leads to the check-in when the statement is late', () => {
    const selected = { dataThrough: '2026-11-30T15:00:00.000Z', comparable: false };
    render(<Screen insights={panelInsights({ selected })} />);

    expect(textOf()).toContain('dados até 30/11');
    expect(inPanel().getByRole('link', { name: 'Fazer check-in' })).toHaveAttribute(
      'href',
      '/check-in'
    );
  });

  it('closes the sum with the refunds', () => {
    render(<Screen insights={panelInsights({ spending: { expense: 95000 } })} />);

    expect(textOf()).toContain('− R$ 50,00 em estornos');
  });

  it('says when there is no spending', () => {
    const insights = panelInsights({
      november: [],
      october: [],
      spending: { expense: 0, projectedExpense: 0 },
    });
    render(<Screen insights={insights} />);

    expect(inPanel().getByText('Nenhum gasto neste período')).toBeInTheDocument();
  });
});

describe('InsightsPanel category', () => {
  it('details the category with its periods, places and entries', async () => {
    render(<Screen insights={panelInsights()} />);
    press(row('Transporte'));

    expect(await inPanel().findByText('Loja Modelo')).toBeInTheDocument();
    expect(inPanel().getByRole('heading', { name: 'Transporte' })).toBeInTheDocument();
    expect(textOf()).toContain('R$ 100,00');
    expect(textOf()).toContain('67% vs. outubro');
    expect(textOf()).toContain('12x');
    expect(textOf()).toContain('Parcelas previstas');
    const columns = inPanel().getByRole('list', { name: 'Valor em cada período' });
    expect(within(columns).getAllByRole('listitem')).toHaveLength(2);
    expect(columns).toHaveTextContent('outubro, R$ 300,00');
    expect(inPanel().getByRole('link', { name: 'Ver 12 lançamentos' })).toHaveAttribute(
      'href',
      '/transactions?type=expense&category=transport'
    );
    expect(requestsTo('/overview/insights/places')[0].params).toEqual({
      periodId: 'p11',
      categoryId: 'transport',
    });
    expect(announcement()).toHaveTextContent('Transporte, R$ 100,00');
  });

  it('has a shorter form of each column amount for narrow columns', () => {
    const november = [historyCategory('transport', 19050000, { name: 'Transporte' })];
    render(<Screen insights={panelInsights({ november })} initial="transport" />);

    const columns = inPanel().getByRole('list', { name: 'Valor em cada período' });

    expect(columns.textContent!.replaceAll('\u00a0', ' ')).toContain('novembro, R$ 190.500,00');
    expect(within(columns).getByText('190,5 mil')).toHaveAttribute('aria-hidden', 'true');
    expect(within(columns).getByText('191 mil')).toHaveAttribute('aria-hidden', 'true');
  });

  it('writes the singular and hides the link with no entry', async () => {
    const november = [historyCategory('transport', 10000, { name: 'Transporte', count: 1 })];
    render(<Screen insights={panelInsights({ november })} initial="transport" />);
    expect(inPanel().getByRole('link', { name: 'Ver 1 lançamento' })).toBeInTheDocument();
    cleanup();

    render(<Screen insights={panelInsights()} initial="food" />);
    expect(await inPanel().findByText('Loja Modelo')).toBeInTheDocument();
    expect(inPanel().queryByRole('link')).not.toBeInTheDocument();
  });

  it('asks nothing about a category with nothing in the period', () => {
    render(<Screen insights={panelInsights()} initial="fun" />);

    expect(textOf()).toContain('R$ 0,00');
    expect(inPanel().getByText('Nada neste período')).toBeInTheDocument();
    expect(inPanel().getByRole('list', { name: 'Valor em cada período' })).toBeInTheDocument();
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it('loads and fails only the places', async () => {
    let fail = true;
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (fail) throw new Error('falhou');
      return answer(config);
    });
    render(<Screen insights={panelInsights()} initial="transport" />);

    expect(inPanel().getByLabelText('Carregando os lugares')).toBeInTheDocument();
    const retry = await inPanel().findByRole('button', { name: 'Tentar de novo' });
    expect(textOf()).toContain('R$ 100,00');
    fail = false;
    press(retry);

    expect(document.activeElement).not.toBe(document.body);
    expect(await inPanel().findByText('Loja Modelo')).toBeInTheDocument();
  });

  it('shows the summary for an id it does not know', () => {
    render(<Screen insights={panelInsights()} initial="lixo" />);

    expect(inPanel().getByRole('heading', { name: 'O que mais mudou' })).toBeInTheDocument();
  });
});

const many = Array.from({ length: 8 }, (_, index) =>
  historyCategory(`c${index}`, 9000 - index * 100)
);

describe('InsightsPanel folded and undetailed', () => {
  it('lists what "Demais" joins and opens one of them', async () => {
    render(<Screen insights={panelInsights({ november: many, october: [] })} initial="others" />);

    expect(inPanel().getByRole('heading', { name: 'Demais' })).toBeInTheDocument();
    expect(textOf()).toContain('R$ 167,00');
    press(row('Categoria c7'));

    expect(await inPanel().findByRole('heading', { name: 'Categoria c7' })).toBeInTheDocument();
  });

  const unposted = [historyCategory('card-unposted', 5000, { name: 'Não detalhado' })];

  it('splits what is not detailed by card and leads to the check-in', async () => {
    render(<Screen insights={panelInsights({ november: unposted, october: [] })} />);
    expect(requestsTo('/overview/card-bills')).toHaveLength(0);
    press(row('Não detalhado'));

    expect(await inPanel().findByText('Cartão A')).toBeInTheDocument();
    expect(inPanel().queryByText('Cartão B')).not.toBeInTheDocument();
    expect(inPanel().queryByText('Cartão C')).not.toBeInTheDocument();
    expect(textOf()).toContain('R$ 50,00');
    expect(inPanel().getByRole('link', { name: 'Fazer check-in' })).toBeInTheDocument();
    expect(requestsTo('/overview/card-bills')[0].params).toEqual({ periodId: 'p11' });
  });

  it('keeps only the total when the cards do not add up to it', async () => {
    const other = [historyCategory('card-unposted', 8000)];
    render(<Screen insights={panelInsights({ november: other })} initial="undetailed" />);

    await waitFor(() =>
      expect(inPanel().queryByLabelText('Carregando as faturas')).not.toBeInTheDocument()
    );
    expect(inPanel().queryByText('Cartão A')).not.toBeInTheDocument();
    expect(textOf()).toContain('R$ 80,00');
  });

  it('keeps the total and the link when the bills fail', async () => {
    mocks.request.mockRejectedValue(new Error('falhou'));
    render(<Screen insights={panelInsights({ november: unposted })} initial="undetailed" />);

    await waitFor(() =>
      expect(inPanel().queryByLabelText('Carregando as faturas')).not.toBeInTheDocument()
    );
    expect(textOf()).toContain('R$ 50,00');
    expect(inPanel().getByRole('link', { name: 'Fazer check-in' })).toBeInTheDocument();
  });
});

describe('InsightsPanel focus', () => {
  it('goes to "Voltar" and returns to the row that opened', async () => {
    render(<Screen insights={panelInsights()} />);
    press(row('Transporte'));
    expect(document.activeElement).not.toBe(document.body);

    const button = await back();
    await waitFor(() => expect(button).toHaveFocus());
    press(button);

    await waitFor(() => expect(row('Transporte')).toHaveFocus());
  });

  it('returns to the legend button that opened', async () => {
    render(<Screen insights={panelInsights()} />);
    const legend = screen.getByRole('button', { name: 'legenda' });
    press(legend);
    const button = await back();
    await waitFor(() => expect(button).toHaveFocus());

    press(button);

    await waitFor(() => expect(legend).toHaveFocus());
  });

  it('stays where the person is when closed from outside', async () => {
    render(<Screen insights={panelInsights()} initial="transport" />);
    const clear = screen.getByRole('button', { name: 'limpar' });
    press(clear);

    await inPanel().findByRole('heading', { name: 'O que mais mudou' });
    expect(clear).toHaveFocus();
  });

  it('does not steal the focus on landing', async () => {
    render(<Screen insights={panelInsights()} initial="transport" />);

    expect(await inPanel().findByText('Loja Modelo')).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });
});

const comparedWith = (november: number, october: number) =>
  panelInsights({
    november: [historyCategory('transport', november, { name: 'Transporte' })],
    october: [historyCategory('transport', october, { name: 'Transporte' })].filter(
      (category) => category.amount > 0
    ),
  });

describe('InsightsPanel fixes', () => {
  it('writes "= normal" in the row under the limit, without arrow or amount', () => {
    render(
      <Screen
        insights={panelInsights({
          november: [
            historyCategory('food', 90000, { name: 'Alimentação' }),
            historyCategory('home', 52000, { name: 'Moradia' }),
            historyCategory('transport', 10000, { name: 'Transporte' }),
          ],
          october: [
            historyCategory('food', 40000, { name: 'Alimentação' }),
            historyCategory('home', 49000, { name: 'Moradia' }),
            historyCategory('transport', 12000, { name: 'Transporte' }),
          ],
        })}
      />
    );

    const stable = row('Moradia');
    expect(stable).toHaveTextContent('= normal');
    expect(stable).not.toHaveTextContent('▲');
    expect(stable).not.toHaveTextContent('subiu');
    expect(stable).not.toHaveTextContent('30,00');
    const names = inPanel()
      .getAllByRole('listitem')
      .map((item) => item.textContent!.slice(0, 5));
    expect(names).toEqual(['Alime', 'Morad', 'Trans']);
  });

  it('marks "Não detalhado" with the dashed dot', () => {
    const november = [historyCategory('card-unposted', 5000)];
    render(<Screen insights={panelInsights({ november, october: [] })} />);

    expect(row('Não detalhado').querySelector('[aria-hidden]')).toHaveClass('border-dashed');
  });

  it('tells the screen reader which column is the chosen one', () => {
    render(<Screen insights={panelInsights()} initial="fun" />);

    const columns = inPanel().getByRole('list', { name: 'Valor em cada período' });
    const [october, november] = within(columns).getAllByRole('listitem');
    expect(november).toHaveTextContent('novembro, R$ 0,00, selecionado');
    expect(october).not.toHaveTextContent('selecionado');
  });

  it('has no empty list in "Demais" nor in "Não detalhado"', async () => {
    render(
      <Screen
        insights={panelInsights({ november: many.slice(0, 6), october: many })}
        initial="others"
      />
    );
    expect(inPanel().getByText('Nada neste período')).toBeInTheDocument();
    expect(inPanel().queryByRole('list')).not.toBeInTheDocument();
    cleanup();

    const november = [historyCategory('card-unposted', 8000)];
    render(<Screen insights={panelInsights({ november })} initial="undetailed" />);
    await waitFor(() =>
      expect(inPanel().queryByLabelText('Carregando as faturas')).not.toBeInTheDocument()
    );
    expect(inPanel().queryByRole('list')).not.toBeInTheDocument();
  });

  it.each([
    ['novo', 10000, 0],
    ['= normal', 10500, 10000],
  ])('says "%s" in the category view', (note, november, october) => {
    render(<Screen insights={comparedWith(november, october)} initial="transport" />);

    expect(inPanel().getByText(note)).toBeInTheDocument();
    expect(textOf()).not.toContain('vs.');
  });
});

describe('InsightsPanel quick open and close', () => {
  it.each(['row', 'legend'])('keeps the focus when opened by the %s', async (from) => {
    render(<Screen insights={panelInsights()} />);
    const origin = () => {
      if (from === 'row') return row('Transporte');
      return screen.getByRole('button', { name: 'legenda' });
    };
    press(origin());
    // Sem focar o botão, como o Esc: o foco continua onde a abertura o deixou.
    fireEvent.click(screen.getByRole('button', { name: 'limpar' }));

    await waitFor(() => expect(origin()).toHaveFocus());
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(origin()).toHaveFocus();
    expect(inPanel().queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument();
  });
});

// Como o back manda: participação e média só para o que teve gasto no período.
const withFigures = (
  input: Parameters<typeof panelInsights>[0],
  categoryId: string,
  figures: Pick<FinancialInsights['categories'][number], 'share' | 'averageAmount'>
) => {
  const insights = panelInsights(input);
  insights.categories = insights.categories.map((category) => {
    if (category.categoryId !== categoryId) return category;
    return { ...category, ...figures };
  });
  return insights;
};

describe('InsightsPanel share and average', () => {
  const figures = { share: 24.6, averageAmount: 30000 };
  const three = { spending: { periodsCompared: 3 } };

  it('tells the share of the period and the average of the category', () => {
    render(<Screen insights={withFigures(three, 'transport', figures)} initial="transport" />);

    expect(textOf()).toContain('24,6% dos gastos');
    expect(textOf()).toContain('média de R$ 300,00');
  });

  it('names the only compared period', () => {
    render(<Screen insights={withFigures({}, 'transport', figures)} initial="transport" />);

    expect(textOf()).toContain('R$ 300,00 em outubro');
    expect(textOf()).not.toContain('média de');
  });

  it.each([null, -5000, 0])('has no average when it is %s', (averageAmount) => {
    const insights = withFigures(three, 'transport', { share: 10, averageAmount });
    render(<Screen insights={insights} initial="transport" />);

    expect(textOf()).toContain('10% dos gastos');
    expect(textOf()).not.toContain('média de');
  });

  it.each([
    ['open', { isOpen: true, comparable: false }],
    ['late', { comparable: false, dataThrough: '2026-11-30T15:00:00.000Z' }],
  ])('keeps the share and drops the average in a period that is %s', (_label, selected) => {
    const insights = withFigures({ ...three, selected }, 'transport', figures);
    render(<Screen insights={insights} initial="transport" />);

    expect(textOf()).toContain('24,6% dos gastos');
    expect(textOf()).not.toContain('média de');
  });

  it('has neither for a category with nothing in the period', () => {
    render(<Screen insights={panelInsights()} initial="fun" />);

    expect(textOf()).not.toContain('dos gastos');
    expect(textOf()).not.toContain('média de');
  });

  it('tells the average total below the pill', () => {
    render(<Screen insights={panelInsights(three)} />);

    expect(textOf()).toContain('média de R$ 900,00 em 3 períodos');
  });

  it('names the only compared period in the summary', () => {
    render(<Screen insights={panelInsights()} />);

    expect(textOf()).toContain('R$ 900,00 em outubro');
  });

  it('has no average in the summary without comparison', () => {
    render(<Screen insights={panelInsights({ selected: { isOpen: true } })} />);

    expect(textOf()).not.toContain('média de');
    expect(textOf()).not.toContain('em outubro');
  });
});

describe('InsightsPanel long list', () => {
  const november = Array.from({ length: 11 }, (_, index) =>
    historyCategory(`c${index}`, 9000 - index * 100)
  );

  it('closes "Para onde foi" with the rest, which cannot be tapped', () => {
    render(<Screen insights={panelInsights({ november, selected: { isOpen: true } })} />);

    const last = inPanel().getAllByRole('listitem').at(-1)!;
    expect(last.textContent!.replaceAll('\u00a0', ' ')).toContain('Outras 3 categorias');
    expect(last.textContent!.replaceAll('\u00a0', ' ')).toContain('R$ 243,00');
    expect(within(last).queryByRole('button')).not.toBeInTheDocument();
  });
});
