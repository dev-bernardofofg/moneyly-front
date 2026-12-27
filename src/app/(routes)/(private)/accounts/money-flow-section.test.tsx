import type { QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  accounts,
  answer,
  CARD,
  DAILY,
  flow,
  FOOD,
  HOME,
  IDLE,
  MAIN,
  NOW_PERIOD,
  OLD,
  payment,
  SAVINGS,
} from './money-flow-section.fixtures';
import {
  click,
  createClient,
  escape,
  findButton,
  inPanel,
  money,
  named,
  panel,
  renderBlock,
  realTree,
  stubChartSize,
} from './money-flow-section.test-utils';

const mocks = vi.hoisted(() => ({ request: vi.fn(), periodId: 'period-now' }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));
vi.mock('@/contexts/period-provider', () => ({
  usePeriod: () => ({
    selectedPeriodId: mocks.periodId,
    periods: [{ id: 'period-now', isCurrent: true }],
  }),
}));

let client: QueryClient;

const open = async (param?: string) => {
  const view = renderBlock(client, param);
  await screen.findByRole('group', { name: 'Caminho do dinheiro' });
  return view;
};

const level = () => screen.getByTestId('open-level').textContent;
const flowParam = () => new URLSearchParams(window.location.search).get('flow');
const back = () => screen.queryByRole('button', { name: 'Voltar' });
const node = (id: string) => document.querySelector<HTMLElement>(`[data-flow-node="${id}"]`);
const chartButton = async (text: string) =>
  within(await screen.findByRole('group', { name: 'Caminho do dinheiro' })).findByRole(
    'button',
    named(text)
  );
const rowsOf = async (name: string) =>
  within(await inPanel().findByRole('list', { name })).getAllByRole('listitem');
const HINT_ALL = 'Toque num nome para abrir, numa faixa para ver os lançamentos.';
const HINT_LEVEL = 'Toque numa faixa ou categoria para ver os lançamentos.';
const requestsTo = (url: string) =>
  mocks.request.mock.calls
    .map(([config]) => config as AxiosRequestConfig)
    .filter((config) => config.url === url);

beforeEach(() => {
  client = createClient();
  mocks.periodId = 'period-now';
  stubChartSize();
  mocks.request.mockImplementation(answer);
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('money flow in "Tudo"', () => {
  it('sums what came in and went out, and lists the paths from the largest', async () => {
    await open();

    expect(panel()).toHaveTextContent('Entrou nas contasR$ 5.000,00');
    expect(panel()).toHaveTextContent('Saiu das contasR$ 1.818,75');
    expect(panel()).toHaveTextContent('R$ 3.181,25');
    const paths = within(inPanel().getByRole('list', { name: 'Maiores caminhos' }))
      .getAllByRole('button')
      .map((item) => item.textContent);
    expect(paths[0]).toBe(money('Entrou → Principal R$ 5.000,00'));
    expect(paths[1]).toBe(money('Diária → Gastos R$ 998,75'));
    expect(screen.getByText(HINT_ALL)).toBeInTheDocument();
    expect(back()).toBeNull();
  });

  it('asks for the flow of the selected period', async () => {
    await open();

    expect(requestsTo('/overview/money-flow')[0].params).toEqual({ periodId: NOW_PERIOD });
  });

  it('opens every transfer of the period, newest first', async () => {
    await open();
    await click('4 transferências no período');

    const rows = await rowsOf('Transferências');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('10/12'),
      expect.stringContaining('04/12'),
      expect.stringContaining('03/12'),
      expect.stringContaining('02/12'),
    ]);
    expect(rows[2]).toHaveTextContent('Diária → Principal');
    expect(rows[2]).not.toHaveTextContent('voltou');
  });

  it('says when there is no transfer', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      return { data: { ...flow, transfers: [] } };
    });
    await open();

    expect(await inPanel().findByText('Nenhuma transferência neste período.')).toBeInTheDocument();
  });

  it('opens the transfer form', async () => {
    await open();
    await click('Transferir');

    expect(screen.getByRole('dialog', { name: 'Nova transferência' })).toBeInTheDocument();
  });

  it('shows both ways behind a transfer path, marking what came back', async () => {
    await open();
    fireEvent.click(await chartButton('Principal para Diária, R$ 975,00'));

    expect(
      await inPanel().findByRole('heading', { name: 'Principal → Diária' })
    ).toBeInTheDocument();
    expect(panel()).toHaveTextContent('do que saiu de Principal, já descontado o que voltou');
    const rows = await rowsOf('Transferências');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent('voltou');
    expect(rows[0]).not.toHaveTextContent('voltou');
  });

  it('shows the categories behind a spending path and opens the level', async () => {
    await open();
    await click('Principal → Gastos R$ 420,00');

    expect(await inPanel().findByText('Casa')).toBeInTheDocument();
    expect(inPanel().getByText('Mercado')).toBeInTheDocument();
    await click('Abrir gastos');

    await waitFor(() => expect(level()).toBe('expenses'));
  });

  it('clears the selection with "fechar" or by choosing the same path again', async () => {
    await open();
    const link = await chartButton('Principal para Diária, R$ 975,00');
    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-pressed', 'true');

    await click('fechar');
    expect(link).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(link);
    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-pressed', 'false');
    expect(await inPanel().findByText('Entrou nas contas')).toBeInTheDocument();
  });

  it('announces the selection politely', async () => {
    await open();
    await click('Entrou → Principal R$ 5.000,00');

    const announcement = panel().querySelector('[aria-live="polite"]');
    expect(announcement).toHaveTextContent('Entrou → Principal, R$ 5.000,00, 100% do que entrou');
  });

  it('gives the hint of the path under the focus', async () => {
    await open();
    fireEvent.focus(await chartButton('Principal para Diária, R$ 975,00'));

    expect(screen.getByText(/^Principal → Diária, .* do que saiu de Principal$/)).toBeVisible();
  });
});

describe('money flow of one account', () => {
  it('opens from the node and says what was already there', async () => {
    await open();
    fireEvent.click(node(`account:${DAILY}`)!);

    expect(await inPanel().findByRole('heading', { name: 'Diária' })).toBeInTheDocument();
    expect(panel()).toHaveTextContent('EntrouR$ 1.000,00');
    expect(panel()).toHaveTextContent('SaiuR$ 1.023,75');
    expect(panel()).toHaveTextContent('R$ 23,75 já estavam na conta');
    expect(screen.getByText(HINT_LEVEL)).toBeInTheDocument();
  });

  it('opens from a tile of the page', async () => {
    await open();
    await click('bloco Diária');

    await waitFor(() => expect(level()).toBe('account'));
    expect(flowParam()).toBe(DAILY);
  });

  it('transfers from this account and edits it', async () => {
    await open(MAIN);

    expect(await inPanel().findByText('saldo desde 02/11')).toBeInTheDocument();
    await click('Transferir');
    const dialog = screen.getByRole('dialog', { name: 'Nova transferência' });
    await waitFor(() => expect(dialog).toHaveTextContent('Principal'));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await click('Editar conta');
    expect(screen.getByRole('dialog', { name: 'Editar conta' })).toBeInTheDocument();
  });

  it('offers no action on a removed account', async () => {
    const removed = { accountId: OLD, name: 'Antiga', type: 'checking', isActive: false };
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      return {
        data: {
          ...flow,
          accounts: [...flow.accounts, removed],
          income: [{ ...flow.income[0], accountId: OLD }],
        },
      };
    });
    await open(OLD);

    expect(
      await inPanel().findByRole('heading', { name: 'Antiga (removida)' })
    ).toBeInTheDocument();
    expect(inPanel().queryByRole('button', { name: 'Transferir' })).toBeNull();
    expect(inPanel().queryByRole('button', { name: 'Editar conta' })).toBeNull();
    // Só o nome encolhe na trilha: quem diz que a conta saiu fica fora do corte.
    const current = document.querySelector('[aria-current="page"]')!;
    expect(current).toHaveTextContent('Antiga (removida)');
    expect(within(current as HTMLElement).getByText('Antiga')).toHaveClass('truncate');
    expect(within(current as HTMLElement).getByText('(removida)')).toHaveClass('shrink-0');
  });

  it('tells the yield of a savings account', async () => {
    await open(SAVINGS);

    expect(await inPanel().findByText(/rendimento estimado até 24\/12/)).toHaveTextContent(
      '+R$ 12,34'
    );
    expect(inPanel().getByText('Estimativa bruta pelo CDI do Banco Central')).toBeInTheDocument();
  });

  it('lists only the transfers in the direction of the path', async () => {
    await open(DAILY);
    await click('Principal → Diária R$ 1.000,00');

    const rows = await rowsOf('Transferências');
    expect(rows).toHaveLength(2);
    expect(panel()).not.toHaveTextContent('voltou');
  });

  it('says there is nothing for an account without movement', async () => {
    renderBlock(client, IDLE);

    expect(await screen.findByText('Nada por aqui neste período.')).toBeInTheDocument();
    expect(inPanel().getByRole('heading', { name: 'Parada' })).toBeInTheDocument();
  });
});

describe('money flow categories', () => {
  it('asks each account for its largest entries and keeps the eight largest', async () => {
    await open('expenses');
    fireEvent.click(await chartButton('Mercado, R$ 1.098,75'));

    const rows = await rowsOf('Lançamentos');
    expect(rows).toHaveLength(8);
    const params = requestsTo('/transactions/').map((config) => config.params);
    const common = {
      page: 1,
      limit: 8,
      sort: 'amount',
      periodId: NOW_PERIOD,
      type: 'expense',
      category: FOOD,
    };
    expect(params).toHaveLength(2);
    expect(params).toContainEqual({ ...common, accountId: MAIN });
    expect(params).toContainEqual({ ...common, accountId: DAILY });
    const titles = rows.map((row) => row.textContent!.match(/Compra \d+/)![0]);
    expect(titles.slice(0, 3)).toEqual(['Compra 1500', 'Compra 1400', 'Compra 1300']);
    expect(titles).not.toContain('Compra 600');
  });

  it('links to the transactions of each account', async () => {
    await open('expenses');
    fireEvent.click(await chartButton('Mercado, R$ 1.098,75'));

    const link = await inPanel().findByRole('link', { name: 'Ver em Transações, Diária' });
    expect(link).toHaveAttribute(
      'href',
      `/transactions?type=expense&account=${DAILY}&category=${FOOD}`
    );
    expect(inPanel().getByRole('link', { name: 'Ver em Transações, Principal' })).toHaveAttribute(
      'href',
      `/transactions?type=expense&account=${MAIN}&category=${FOOD}`
    );
  });

  it('has one link when only one account spent on it', async () => {
    await open('expenses');
    fireEvent.click(await chartButton('Casa, R$ 320,00'));

    expect(await inPanel().findByRole('link', { name: 'Ver em Transações' })).toHaveAttribute(
      'href',
      `/transactions?type=expense&account=${MAIN}&category=${HOME}`
    );
  });
});

describe('money flow bills', () => {
  const billLink = async (changes: Partial<typeof payment>) => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      return { data: { ...flow, billPayments: [{ ...payment, ...changes }] } };
    });
    await open('bills');
    fireEvent.click(await chartButton('Principal para ' + billName(changes) + ', R$ 400,00'));
    await inPanel().findByText('pago em 05/12');
  };
  const billName = (changes: Partial<typeof payment>) => {
    if (changes.cardId === null) return 'Cartão não identificado · 05/12';
    if (changes.dueDate === null) return 'Cartão Azul · 05/12';
    return 'Cartão Azul · dez';
  };
  const link = () => inPanel().queryByRole('link', { name: 'Ver em Faturas' });

  it('says that bills marked by hand are not here', async () => {
    await open('bills');

    expect(
      screen.getByText(
        'Faturas marcadas como pagas à mão não aparecem: não dá para saber de qual conta o dinheiro saiu.'
      )
    ).toBeInTheDocument();
    expect(panel()).toHaveTextContent('R$ 400,00');
    expect(inPanel().queryByRole('button', { name: 'Transferir' })).toBeNull();
  });

  it('links to the card on the month of the bill', async () => {
    await billLink({});

    expect(link()).toHaveAttribute('href', `/card-bills?card=${CARD}&due=2026-12-07`);
  });

  it('links only to the card without a due day', async () => {
    await billLink({ dueDate: null });

    expect(link()).toHaveAttribute('href', `/card-bills?card=${CARD}`);
  });

  it('has no link without a card', async () => {
    await billLink({ cardId: null, cardName: null, dueDate: null });

    expect(link()).toBeNull();
  });

  it('has no link to a removed card', async () => {
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/accounts/') return answer(config);
      return { data: accounts.filter((account) => account.id !== CARD) };
    });
    await open('bills');
    fireEvent.click(await chartButton('Principal para Cartão Azul · dez, R$ 400,00'));
    await inPanel().findByText('pago em 05/12');

    expect(link()).toBeNull();
  });
});

describe('money flow navigation', () => {
  it('pushes each opened level into the history', async () => {
    await open();
    const before = window.history.length;

    fireEvent.click(await chartButton('Gastos, R$ 1.418,75, abrir'));

    expect(flowParam()).toBe('expenses');
    expect(window.history.length).toBe(before + 1);
  });

  it('replaces the level when "Voltar" has nothing to go back to', async () => {
    await open('expenses');
    const go = vi.spyOn(window.history, 'go');
    const before = window.history.length;

    await click('Voltar');

    await waitFor(() => expect(level()).toBe('all'));
    expect(flowParam()).toBeNull();
    expect(window.history.length).toBe(before);
    expect(go).not.toHaveBeenCalled();
  });

  it('goes back through the history, once even if tapped twice', async () => {
    await open();
    fireEvent.click(await chartButton('Gastos, R$ 1.418,75, abrir'));
    await waitFor(() => expect(flowParam()).toBe('expenses'));
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});

    await click('Voltar');
    await click('Voltar');

    expect(go.mock.calls).toEqual([[-1]]);
  });

  it('climbs one level at a time after going in and out of accounts', async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await waitFor(() => expect(flowParam()).toBe(MAIN));
    fireEvent.click(await chartButton('Diária, R$ 1.000,00, abrir'));
    await waitFor(() => expect(flowParam()).toBe(DAILY));
    fireEvent.click(await chartButton('Principal, R$ 25,00, abrir'));
    await waitFor(() => expect(flowParam()).toBe(MAIN));

    await click('Voltar');
    await waitFor(() => expect(flowParam()).toBeNull());
    await waitFor(() => expect(level()).toBe('all'));
  });

  it('follows the back button of the browser', async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await waitFor(() => expect(flowParam()).toBe(MAIN));
    fireEvent.click(await chartButton('Faturas, R$ 400,00, abrir'));
    await waitFor(() => expect(flowParam()).toBe('bills'));
    const trail = () => screen.getByRole('navigation', { name: 'Caminho até aqui' });
    expect(trail()).toHaveTextContent('TudoPrincipalFaturas');

    act(() => window.history.back());

    await waitFor(() => expect(level()).toBe('account'));
    expect(trail()).toHaveTextContent('TudoPrincipal');
    expect(trail()).not.toHaveTextContent('Faturas');
    await click('Voltar');
    await waitFor(() => expect(level()).toBe('all'));
  });

  it('goes straight to a level of the breadcrumb', async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await waitFor(() => expect(flowParam()).toBe(MAIN));
    fireEvent.click(await chartButton('Faturas, R$ 400,00, abrir'));
    await waitFor(() => expect(level()).toBe('bills'));

    await click('Tudo');

    await waitFor(() => expect(level()).toBe('all'));
    expect(flowParam()).toBeNull();
  });

  it('keeps an unknown address and shows "Tudo"', async () => {
    await open('not-an-account');

    expect(level()).toBe('all');
    expect(flowParam()).toBe('not-an-account');
  });

  it('shows "Tudo" for the address of a credit card', async () => {
    await open(CARD);

    expect(level()).toBe('all');
    expect(await inPanel().findByText('Entrou nas contas')).toBeInTheDocument();
  });

  it('waits for the accounts before reading the account of the address', async () => {
    let arrive = () => {};
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/accounts/') return answer(config);
      await new Promise<void>((resolve) => (arrive = resolve));
      return answer(config);
    });
    renderBlock(client, IDLE);
    await waitFor(() => expect(requestsTo('/overview/money-flow')).toHaveLength(1));
    await act(async () => {});

    expect(screen.getByLabelText('Carregando o caminho do dinheiro')).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
    await act(async () => arrive());
    await screen.findByRole('complementary');

    expect(await inPanel().findByRole('heading', { name: 'Parada' })).toBeInTheDocument();
    expect(flowParam()).toBe(IDLE);
  });

  it('clears the selection and the hint when the level changes', async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await waitFor(() => expect(flowParam()).toBe(MAIN));
    const link = await chartButton('Principal para Diária, R$ 1.000,00');
    fireEvent.click(link);
    fireEvent.focus(link);

    act(() => window.history.back());

    await waitFor(() => expect(level()).toBe('all'));
    expect(screen.getByText(HINT_ALL)).toBeInTheDocument();
    expect(await inPanel().findByText('Entrou nas contas')).toBeInTheDocument();
  });
});

describe('money flow trail on a phone', () => {
  // O jsdom não aplica o Tailwind: a classe diz em que largura cada item aparece.
  const itemsOfTrail = () =>
    [...screen.getByRole('navigation', { name: 'Caminho até aqui' }).querySelectorAll('li')].map(
      (item) => {
        let text = '…';
        if (item.querySelector('button, [aria-current]')) text = item.textContent!;
        else if (item.getAttribute('role') === 'presentation') text = '>';
        let shown = 'always';
        if (item.classList.contains('max-sm:hidden')) shown = 'from sm';
        if (item.classList.contains('sm:hidden')) shown = 'below sm';
        return `${text} ${shown}`;
      }
    );
  const openOne = async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await waitFor(() => expect(flowParam()).toBe(MAIN));
  };

  const openThree = async () => {
    await openOne();
    fireEvent.click(await chartButton('Faturas, R$ 400,00, abrir'));
    await waitFor(() => expect(level()).toBe('bills'));
    await click('bloco Diária');
    await waitFor(() => expect(level()).toBe('account'));
  };

  it('has no ellipsis with a single level', async () => {
    await openOne();

    expect(itemsOfTrail()).toEqual(['Tudo always', '> always', 'Principal always']);
  });

  it('trades every level in between for one ellipsis', async () => {
    await openThree();

    expect(itemsOfTrail()).toEqual([
      'Tudo always',
      '> always',
      '… below sm',
      '> below sm',
      'Principal from sm',
      '> from sm',
      'Faturas from sm',
      '> from sm',
      'Diária always',
    ]);
  });

  it('says nothing of the ellipsis to a screen reader', async () => {
    await openThree();

    const spoken = within(screen.getByRole('navigation', { name: 'Caminho até aqui' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(spoken).toEqual(['Tudo', 'Principal', 'Faturas', 'Diária']);
  });
});

describe('money flow with a key held down', () => {
  const hold = (target: Element, key: string) => fireEvent.keyDown(target, { key, repeat: true });

  it('opens a name once', async () => {
    await open();
    const name = node('expenses')!;

    for (const key of ['Enter', ' ']) hold(name, key);
    expect(level()).toBe('all');
    fireEvent.keyDown(name, { key: 'Enter' });

    await waitFor(() => expect(level()).toBe('expenses'));
  });

  it('selects a path once', async () => {
    await open();
    const path = await chartButton('Principal para Diária, R$ 975,00');

    fireEvent.keyDown(path, { key: 'Enter' });
    hold(path, 'Enter');

    expect(path).toHaveAttribute('aria-pressed', 'true');
  });

  // Num botão nativo é o navegador que clica a cada repetição: barrar o padrão é barrar o clique.
  it('does not click "Voltar", the trail nor the panel again', async () => {
    await open(MAIN);
    const row = await findButton('Principal → Diária R$ 1.000,00');
    const buttons = [back()!, screen.getByRole('button', { name: 'Tudo' }), row];

    for (const button of buttons) {
      expect(hold(button, 'Enter')).toBe(false);
      expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    }
  });

  it('leaves the keys of a dialog alone', async () => {
    await open();
    await click('Transferir');
    const dialog = screen.getByRole('dialog', { name: 'Nova transferência' });

    expect(hold(within(dialog).getAllByRole('button')[0], 'Enter')).toBe(true);
  });
});

describe('money flow with the Esc key', () => {
  it('undoes the selection first, then goes up one level', async () => {
    await open('expenses');
    fireEvent.click(await chartButton('Casa, R$ 320,00'));
    const category = await chartButton('Casa, R$ 320,00');
    category.focus();

    escape();
    expect(category).toHaveAttribute('aria-pressed', 'false');
    expect(level()).toBe('expenses');

    escape();
    await waitFor(() => expect(level()).toBe('all'));
  });

  it('keeps working after the focused row of the panel leaves', async () => {
    await open();
    const row = await findButton('Entrou → Principal R$ 5.000,00');
    row.focus();
    fireEvent.click(row);

    expect(panel()).toHaveFocus();
    escape();

    expect(await inPanel().findByText('Entrou nas contas')).toBeInTheDocument();
  });

  it('keeps the focus in the block after "fechar"', async () => {
    await open();
    await click('Entrou → Principal R$ 5.000,00');
    const close = await findButton('fechar');
    close.focus();
    fireEvent.click(close);

    expect(panel()).toHaveFocus();
  });

  it('does nothing outside the block', async () => {
    await open('expenses');
    screen.getByRole('button', { name: 'bloco Diária' }).focus();

    escape();

    expect(level()).toBe('expenses');
  });

  it('only closes the dialog that is open', async () => {
    await open();
    await click('4 transferências no período');
    const rows = await rowsOf('Transferências');
    fireEvent.click(within(rows[0]).getByRole('button', named('Remover transferência')));
    const dialog = screen.getByRole('dialog', { name: 'Remover transferência' });

    fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Cancelar' }), { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      inPanel().getByRole('heading', { name: 'Transferências do período' })
    ).toBeInTheDocument();
  });
});

describe('money flow focus', () => {
  it('stays put on the first load', async () => {
    await open('expenses');

    expect(document.body).toHaveFocus();
  });

  it('goes to "Voltar" on opening and back to the name it came from', async () => {
    await open();
    fireEvent.click(node('expenses')!);
    await waitFor(() => expect(back()).toHaveFocus());

    fireEvent.click(back()!);

    await waitFor(() => expect(node('expenses')).toHaveFocus());
  });

  it('goes to the chart when the name it came from is gone', async () => {
    renderBlock(client, IDLE);
    await click('Voltar');

    await waitFor(() => expect(level()).toBe('all'));
    await waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector('[data-flow-card]'))
    );
  });
});

describe('money flow going up after the history moved without it', () => {
  const settled = async (param: string | null) => {
    await waitFor(() => expect(flowParam()).toBe(param));
    await screen.findByRole('group', { name: 'Caminho do dinheiro' });
  };
  const openAccount = async (name: string, accountId: string) => {
    fireEvent.click(await chartButton(name));
    await settled(accountId);
  };
  const goDeep = async () => {
    await open();
    fireEvent.click(node(`account:${MAIN}`)!);
    await settled(MAIN);
    await openAccount('Diária, R$ 1.000,00, abrir', DAILY);
  };
  const goUp = async (param: string | null) => {
    await click('Voltar');
    await settled(param);
    expect(window.location.pathname).toBe('/accounts');
  };
  const browse = async (steps: number, param: string | null) => {
    act(() => window.history.go(steps));
    await settled(param);
  };

  it('keeps the way up after a visit to another screen', async () => {
    await goDeep();
    cleanup();
    window.history.pushState(null, '', '/transactions');
    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe('/accounts'));
    render(realTree(client));
    await settled(DAILY);

    await goUp(MAIN);
    await goUp(null);
  });

  it('does not reuse the trail for who comes in "Tudo"', async () => {
    await goDeep();
    cleanup();
    await open();

    expect(back()).toBeNull();
    fireEvent.click(node(`account:${DAILY}`)!);
    await settled(DAILY);
    await goUp(null);
  });

  it('opens again the account of a level left behind by two backs', async () => {
    await goDeep();
    await browse(-2, null);

    fireEvent.click(node(`account:${DAILY}`)!);
    await settled(DAILY);
    await goUp(null);
  });

  it('goes up from a removed account known only after a period change', async () => {
    const removed = { accountId: OLD, name: 'Antiga', type: 'checking', isActive: false };
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      if (config.params.periodId === NOW_PERIOD) return { data: flow };
      return {
        data: {
          ...flow,
          periodId: config.params.periodId,
          accounts: [...flow.accounts, removed],
          income: [{ ...flow.income[0], accountId: OLD }],
        },
      };
    });
    const view = await open(OLD);
    expect(level()).toBe('all');
    mocks.periodId = 'period-old';
    view.rerender(realTree(client));
    await waitFor(() => expect(level()).toBe('account'));
    const go = vi.spyOn(window.history, 'go');

    await goUp(null);
    expect(go).not.toHaveBeenCalled();
  });

  it('goes up after the forward of two steps at once', async () => {
    await goDeep();
    await browse(-2, null);
    await browse(2, DAILY);

    await goUp(MAIN);
    await goUp(null);
  });

  // O history.go falso não anda: quem solta a trava é o popstate ou, na falta dele, o tempo.
  const tapBack = () => fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
  const stuckBack = async () => {
    await goDeep();
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
    vi.useFakeTimers();
    tapBack();
    tapBack();
    expect(go).toHaveBeenCalledTimes(1);
    return go;
  };

  it('unlocks "Voltar" when the popstate arrives', async () => {
    const go = await stuckBack();

    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    tapBack();

    expect(go).toHaveBeenCalledTimes(2);
  });

  it('keeps "Voltar" locked while the history is on its way, but not forever', async () => {
    const go = await stuckBack();

    act(() => void vi.advanceTimersByTime(2000));
    tapBack();
    expect(go).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(3000));
    tapBack();

    expect(go).toHaveBeenCalledTimes(2);
  });

  // O período novo não responde até o teste mandar: a tela continua com o anterior.
  const changePeriodSlowly = (view: ReturnType<typeof renderBlock>) => {
    let arrive = () => {};
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      if (config.params.periodId !== NOW_PERIOD) {
        await new Promise<void>((resolve) => (arrive = resolve));
      }
      return answer(config);
    });
    mocks.periodId = 'period-old';
    view.rerender(realTree(client));
    return async () => {
      await act(async () => arrive());
      await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull());
    };
  };
  const tapTileAfterBrowserBack = async (accountId: string) => {
    window.history.replaceState(null, '', '/dashboard');
    window.history.pushState(null, '', '/accounts');
    const view = render(realTree(client));
    await screen.findByRole('group', { name: 'Caminho do dinheiro' });
    fireEvent.click(node(`account:${accountId}`)!);
    await settled(accountId);
    const arrive = changePeriodSlowly(view);
    await browse(-1, null);
    await click('bloco Diária');
    await waitFor(() => expect(flowParam()).toBe(DAILY));
    await arrive();
  };

  it('goes up from a level opened again while another period loads', async () => {
    await tapTileAfterBrowserBack(DAILY);

    await goUp(null);
  });

  it('goes to "Tudo" from a level opened while another period loads', async () => {
    await tapTileAfterBrowserBack(MAIN);

    await click('Tudo');
    await settled(null);
    expect(window.location.pathname).toBe('/accounts');
  });

  it('ignores an open asked before the flow arrives', async () => {
    renderBlock(client);
    await click('bloco Diária');

    await screen.findByRole('group', { name: 'Caminho do dinheiro' });
    expect(flowParam()).toBeNull();
    expect(level()).toBe('all');
  });
});

describe('money flow panel size and place', () => {
  const paths = () =>
    within(inPanel().getByRole('list', { name: 'Maiores caminhos' })).getAllByRole('button');
  const scroll = () => vi.spyOn(Element.prototype, 'scrollIntoView');
  const screenWidth = (wide: boolean) =>
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: wide && query === '(min-width: 1024px)',
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList
    );

  it('shows six paths and the rest on demand, closing again on a new level', async () => {
    await open(MAIN);
    await inPanel().findByRole('list', { name: 'Maiores caminhos' });
    expect(paths()).toHaveLength(6);

    await click('Mais 1 caminho');
    expect(paths()).toHaveLength(7);
    expect(paths()[6]).toHaveFocus();
    await click('Tudo');
    await inPanel().findByText('Entrou nas contas');
    fireEvent.click(node(`account:${MAIN}`)!);

    await inPanel().findByRole('button', { name: 'Mais 1 caminho' });
    expect(paths()).toHaveLength(6);
  });

  it('leaves the focus on the chart when the section renders again', async () => {
    await open(MAIN);
    await click('Mais 1 caminho');
    const link = await chartButton('Principal para Diária, R$ 1.000,00');

    act(() => link.focus());

    expect(link).toHaveFocus();
  });

  it('closes the other paths on a period change', async () => {
    const view = await open(MAIN);
    await click('Mais 1 caminho');
    mocks.periodId = 'period-old';
    view.rerender(realTree(client));

    await inPanel().findByRole('button', { name: 'Mais 1 caminho' });
    expect(paths()).toHaveLength(6);
  });

  it('shows five paths on a phone', async () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(360);
    await open(MAIN);
    await inPanel().findByRole('button', { name: 'Mais 2 caminhos' });

    expect(paths()).toHaveLength(5);
  });

  it('brings the panel into view after a selection on the chart, below lg', async () => {
    screenWidth(false);
    const scrolled = scroll();
    await open();

    fireEvent.click(await chartButton('Principal para Diária, R$ 975,00'));

    expect(scrolled).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' });
    expect(scrolled.mock.contexts[0]).toBe(panel());
  });

  it('does not scroll for a selection made in the panel or with the panel beside', async () => {
    screenWidth(false);
    const scrolled = scroll();
    await open();
    await click('Entrou → Principal R$ 5.000,00');
    expect(scrolled).not.toHaveBeenCalled();
    cleanup();

    screenWidth(true);
    await open();
    fireEvent.click(await chartButton('Principal para Diária, R$ 975,00'));

    expect(scrolled).not.toHaveBeenCalled();
  });
});

describe('money flow note of the discounted transfers', () => {
  const answerTransfers = (transfers: typeof flow.transfers) =>
    mocks.request.mockImplementation(async (config: AxiosRequestConfig) => {
      if (config.url !== '/overview/money-flow') return answer(config);
      return { data: { ...flow, transfers } };
    });
  const send = (fromAccountId: string, toAccountId: string, amount: number) => ({
    fromAccountId,
    toAccountId,
    amount,
    count: 1,
  });

  it('is there when a circle of three accounts was discounted', async () => {
    answerTransfers([
      send(MAIN, DAILY, 100000),
      send(DAILY, SAVINGS, 30000),
      send(SAVINGS, MAIN, 10000),
    ]);
    await open();
    fireEvent.click(await chartButton('Principal para Diária, R$ 900,00'));

    await inPanel().findByRole('heading', { name: 'Principal → Diária' });
    expect(panel()).toHaveTextContent('já descontado o que voltou');
  });

  it('is not there when nothing was discounted', async () => {
    answerTransfers([send(MAIN, DAILY, 100000)]);
    await open();
    fireEvent.click(await chartButton('Principal para Diária, R$ 1.000,00'));

    await inPanel().findByRole('heading', { name: 'Principal → Diária' });
    expect(panel()).not.toHaveTextContent('já descontado');
  });
});
