import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { FlowLevel, IWithAmount } from '@/types/routes-accounts.type';
import { describe, expect, it } from 'vitest';
import {
  buildFlowGraph,
  flowTotals,
  formatShare,
  netTransfers,
  selectionOf,
} from './money-flow.helpers';

const send = (fromAccountId: string, toAccountId: string, amount: number) => ({
  fromAccountId,
  toAccountId,
  amount,
  count: 1,
});

const account = (
  accountId: string,
  name: string,
  type: 'checking' | 'savings' = 'checking',
  isActive = true
) => ({ accountId, name, type, isActive });

const entry = (accountId: string, categoryId: string, amount: number) => ({
  accountId,
  categoryId,
  name: `Categoria ${categoryId}`,
  amount,
  count: 1,
});

const bill = (accountId: string, amount: number, date = '2026-10-05T15:00:00.000Z') => ({
  accountId,
  date,
  amount,
  cardId: null as string | null,
  cardName: null as string | null,
  dueDate: null as string | null,
});

const cardBill = (accountId: string, amount: number, dueDate: string | null) => {
  const payment = bill(accountId, amount);
  payment.cardId = 'card-a';
  payment.cardName = 'Cartão A';
  payment.dueDate = dueDate;
  return payment;
};

const EMPTY: MoneyFlow = {
  periodId: 'period',
  accounts: [],
  income: [],
  expenses: [],
  transfers: [],
  billPayments: [],
};

const flow: MoneyFlow = {
  periodId: 'period',
  accounts: [
    account('main', 'Principal'),
    account('daily', 'Diária'),
    account('box', 'Caixinha', 'savings'),
  ],
  income: [
    entry('main', 'salary', 10000),
    entry('main', 'freelance', 3000),
    entry('daily', 'salary', 100),
  ],
  expenses: [
    entry('main', 'c1', 700),
    entry('main', 'c9', 500),
    entry('daily', 'c1', 2000),
    entry('daily', 'c2', 1500),
    entry('daily', 'c3', 1200),
    entry('daily', 'c4', 1100),
    entry('daily', 'c5', 900),
    entry('daily', 'c6', 700),
    entry('daily', 'c7', 400),
    entry('daily', 'c8', 200),
  ],
  transfers: [
    send('main', 'daily', 7000),
    send('daily', 'main', 25),
    send('box', 'daily', 4800),
    send('daily', 'box', 2700),
  ],
  billPayments: [bill('main', 7200), bill('daily', 230), bill('daily', 200)],
};

const ALL: FlowLevel = { kind: 'all' };
const accountLevel = (accountId: string): FlowLevel => ({ kind: 'account', accountId });

const columns = (level: FlowLevel, data = flow) =>
  Object.fromEntries(buildFlowGraph(data, level).nodes.map(({ id, column }) => [id, column]));
const amounts = (level: FlowLevel, data = flow) =>
  Object.fromEntries(buildFlowGraph(data, level).links.map(({ id, amount }) => [id, amount]));
const nodeOf = (level: FlowLevel, id: string, data = flow) =>
  buildFlowGraph(data, level).nodes.find((node) => node.id === id);

describe('netTransfers', () => {
  it('discounts what came back', () => {
    expect(netTransfers([send('a', 'b', 7000), send('b', 'a', 25)])).toEqual([
      { from: 'a', to: 'b', amount: 6975 },
    ]);
  });

  it('drops a pair that cancels out', () => {
    expect(netTransfers([send('a', 'b', 100), send('b', 'a', 100)])).toEqual([]);
  });

  it('breaks a circle by its smallest amount', () => {
    expect(netTransfers([send('a', 'b', 100), send('b', 'c', 80), send('c', 'a', 30)])).toEqual([
      { from: 'a', to: 'b', amount: 70 },
      { from: 'b', to: 'c', amount: 50 },
    ]);
  });

  it('breaks circles that share a pair the same way in any order', () => {
    const transfers = [
      send('a', 'b', 100),
      send('b', 'c', 60),
      send('c', 'a', 50),
      send('b', 'd', 70),
      send('d', 'a', 90),
    ];

    expect(netTransfers([...transfers].reverse())).toEqual(netTransfers(transfers));
  });

  it('returns the pairs sorted by their ends', () => {
    expect(netTransfers([send('b', 'c', 10), send('a', 'b', 20)])).toEqual([
      { from: 'a', to: 'b', amount: 20 },
      { from: 'b', to: 'c', amount: 10 },
    ]);
  });
});

describe('buildFlowGraph in all', () => {
  it('links income, the net between accounts, bills and expenses', () => {
    expect(amounts(ALL)).toEqual({
      'income>account:main': 13000,
      'income>account:daily': 100,
      'account:main>account:daily': 6975,
      'account:box>account:daily': 2100,
      'account:main>bills': 7200,
      'account:daily>bills': 430,
      'account:main>expenses': 1200,
      'account:daily>expenses': 8000,
    });
    expect(columns(ALL)).toEqual({
      income: 0,
      'account:main': 1,
      'account:box': 1,
      'account:daily': 2,
      bills: 3,
      expenses: 3,
    });
  });

  it('names a savings account by the side its money is on', () => {
    expect(nodeOf(ALL, 'account:box')?.name).toBe('Veio de Caixinha');

    const data = { ...flow, transfers: [send('main', 'daily', 7000), send('daily', 'box', 2700)] };

    expect(nodeOf(ALL, 'account:box', data)?.name).toBe('Foi para Caixinha');
    expect(columns(ALL, data)['account:box']).toBe(columns(ALL, data).expenses);
    expect(columns(ALL, data).expenses).toBe(3);
  });

  it('keeps the plain name of a savings account in the middle', () => {
    const data = { ...flow, transfers: [send('main', 'box', 500), send('box', 'daily', 300)] };

    expect(nodeOf(ALL, 'account:box', data)?.name).toBe('Caixinha');
    expect(columns(ALL, data)).toMatchObject({
      'account:main': 1,
      'account:box': 2,
      'account:daily': 3,
      expenses: 4,
    });
  });

  it('ends with savings, bills and expenses, whatever the amounts', () => {
    const data = {
      ...flow,
      transfers: [send('main', 'daily', 7000), send('daily', 'box', 10)],
    };
    const last = buildFlowGraph(data, ALL)
      .nodes.filter(({ column }) => column === 3)
      .map(({ id }) => id);

    expect(last).toEqual(['account:box', 'bills', 'expenses']);
  });

  it('keeps the plain name of a savings account for sentences', () => {
    const data = { ...flow, transfers: [send('daily', 'box', 2700)] };
    const graph = buildFlowGraph(data, ALL);

    expect(nodeOf(ALL, 'account:box', data)).toMatchObject({
      name: 'Foi para Caixinha',
      plainName: 'Caixinha',
    });
    expect(selectionOf(graph, 'account:daily>account:box')?.title).toBe('Diária → Caixinha');
    for (const node of buildFlowGraph(flow, accountLevel('daily')).nodes) {
      expect(node.plainName).toBe(node.name);
    }
  });

  it('names an account missing from the list as removed', () => {
    const data = { ...flow, transfers: [send('gone', 'main', 50)] };

    expect(nodeOf(ALL, 'account:gone', data)?.name).toBe('Conta removida');
    expect(nodeOf(accountLevel('main'), 'from:gone', data)?.name).toBe('Conta removida');
  });

  it('hides the amount of the accounts, but not of a savings account at an end', () => {
    const shown = buildFlowGraph(flow, ALL).nodes.map(({ id, showAmount }) => [id, showAmount]);

    expect(Object.fromEntries(shown)).toEqual({
      income: true,
      'account:main': false,
      'account:box': true,
      'account:daily': false,
      bills: true,
      expenses: true,
    });
  });

  it('hides the amount of a savings account with money both ways', () => {
    const data = { ...flow, transfers: [send('main', 'box', 500), send('box', 'daily', 300)] };
    const received = { ...flow, transfers: [send('daily', 'box', 2700)] };

    expect(nodeOf(ALL, 'account:box', data)?.showAmount).toBe(false);
    expect(nodeOf(ALL, 'account:box', received)?.showAmount).toBe(true);
  });

  it('opens the level of each name', () => {
    expect(nodeOf(ALL, 'income')?.opens).toEqual({ kind: 'income' });
    expect(nodeOf(ALL, 'bills')?.opens).toEqual({ kind: 'bills' });
    expect(nodeOf(ALL, 'expenses')?.opens).toEqual({ kind: 'expenses' });
    expect(nodeOf(ALL, 'account:box')?.opens).toEqual(accountLevel('box'));
  });

  it('tells what is inside each link', () => {
    const detail = (id: string) =>
      buildFlowGraph(flow, ALL).links.find((link) => link.id === id)?.detail;

    expect(detail('income>account:main')).toEqual({
      kind: 'categories',
      opens: 'income',
      items: [
        { categoryId: 'salary', name: 'Categoria salary', amount: 10000 },
        { categoryId: 'freelance', name: 'Categoria freelance', amount: 3000 },
      ],
    });
    expect(detail('account:main>account:daily')).toEqual({
      kind: 'transfers',
      from: 'main',
      to: 'daily',
      bothWays: true,
    });
    expect(detail('account:main>bills')).toEqual({
      kind: 'bills',
      payments: [bill('main', 7200)],
    });
  });

  it('gives each link the share of what leaves its origin', () => {
    const link = buildFlowGraph(flow, ALL).links.find(({ id }) => id === 'income>account:daily');

    expect(link?.share).toBeCloseTo(100 / 13100);
  });

  it('marks a removed account', () => {
    const data = {
      ...flow,
      accounts: [account('main', 'Principal', 'checking', false), ...flow.accounts.slice(1)],
    };

    expect(nodeOf(ALL, 'account:main', data)?.name).toBe('Principal (removida)');
  });

  it('draws one account without card nor transfer in three columns', () => {
    const data: MoneyFlow = {
      ...EMPTY,
      accounts: [account('main', 'Principal')],
      income: [entry('main', 'salary', 1000)],
      expenses: [entry('main', 'c1', 400), entry('main', 'c2', 0)],
    };

    expect(columns(ALL, data)).toEqual({ income: 0, 'account:main': 1, expenses: 2 });
    expect(amounts(ALL, data)).toEqual({
      'income>account:main': 1000,
      'account:main>expenses': 400,
    });
  });

  it('is empty without movement', () => {
    expect(buildFlowGraph(EMPTY, ALL)).toEqual({ nodes: [], links: [] });
    expect(buildFlowGraph(flow, accountLevel('unknown'))).toEqual({ nodes: [], links: [] });
  });
});

describe('buildFlowGraph in an account', () => {
  it('uses the full amount of both sides', () => {
    expect(amounts(accountLevel('daily'))).toMatchObject({
      'from:main>account:daily': 7000,
      'account:daily>to:main': 25,
      'from:box>account:daily': 4800,
      'account:daily>to:box': 2700,
    });
    expect(columns(accountLevel('daily'))).toMatchObject({
      'in:salary': 0,
      'from:main': 0,
      'account:daily': 1,
      bills: 2,
      'to:box': 2,
      'out:c1': 2,
    });
  });

  it('keeps five categories and joins the others', () => {
    const data = amounts(accountLevel('daily'));

    expect(Object.keys(data).filter((id) => id.includes('>out:'))).toHaveLength(6);
    expect(data['account:daily>out:rest']).toBe(1300);
  });

  it('does not open the account it is already in, and shows only its name', () => {
    const graph = buildFlowGraph(flow, accountLevel('daily'));

    expect(nodeOf(accountLevel('daily'), 'account:daily')?.showAmount).toBe(false);
    expect(nodeOf(accountLevel('daily'), 'from:box')?.showAmount).toBe(true);

    expect(nodeOf(accountLevel('daily'), 'account:daily')?.opens).toBeNull();
    expect(selectionOf(graph, 'account:daily')).toBeNull();
    expect(nodeOf(accountLevel('daily'), 'from:box')?.opens).toEqual(accountLevel('box'));
    expect(nodeOf(accountLevel('daily'), 'from:box')?.tone).toBe('savings');
    expect(nodeOf(accountLevel('daily'), 'bills')?.opens).toEqual({ kind: 'bills' });
  });
});

describe('flowTotals', () => {
  it('sums the full amounts of an account', () => {
    expect(flowTotals(flow, accountLevel('daily'))).toEqual({
      income: 11900,
      outcome: 11155,
      alreadyThere: 0,
    });
    expect(flowTotals(flow, accountLevel('main'))).toEqual({
      income: 13025,
      outcome: 15400,
      alreadyThere: 2375,
    });
  });

  it('leaves transfers out of the other levels', () => {
    const totals = (level: FlowLevel) => flowTotals(flow, level);

    expect(totals(ALL)).toEqual({ income: 13100, outcome: 16830, alreadyThere: 0 });
    expect(totals({ kind: 'income' })).toEqual({ income: 13100, outcome: 0, alreadyThere: 0 });
    expect(totals({ kind: 'expenses' })).toEqual({ income: 0, outcome: 9200, alreadyThere: 0 });
    expect(totals({ kind: 'bills' })).toEqual({ income: 0, outcome: 7630, alreadyThere: 0 });
  });
});

describe('buildFlowGraph in income and expenses', () => {
  it('links the income categories to the accounts', () => {
    expect(amounts({ kind: 'income' })).toEqual({
      'in:salary>account:main': 10000,
      'in:freelance>account:main': 3000,
      'in:salary>account:daily': 100,
    });
    expect(columns({ kind: 'income' })).toMatchObject({ 'in:salary': 0, 'account:main': 1 });
  });

  it('shows the seven largest categories and the rest', () => {
    const graph = buildFlowGraph(flow, { kind: 'expenses' });
    const categories = graph.nodes.filter(({ id }) => id.startsWith('out:'));
    const total = graph.links.reduce((sum, link) => sum + link.amount, 0);

    expect(categories).toHaveLength(8);
    expect(total).toBe(9200);
    expect(selectionOf(graph, 'out:rest')).toEqual({
      title: 'Demais',
      amount: 600,
      share: 600 / 9200,
      shareOf: 'dos gastos',
      detail: {
        kind: 'categories',
        opens: null,
        items: [
          { categoryId: 'c7', name: 'Categoria c7', amount: 400 },
          { categoryId: 'c8', name: 'Categoria c8', amount: 200 },
        ],
      },
    });
  });

  it('keeps the rest last, merged across accounts', () => {
    const data = {
      ...flow,
      expenses: [
        ...Array.from({ length: 7 }, (_, i) => entry('daily', `k${i}`, 1000 - i)),
        entry('daily', 'x', 900),
        entry('daily', 'y', 800),
        entry('main', 'x', 90),
        entry('main', 'z', 500),
      ],
    };
    const graph = buildFlowGraph(data, { kind: 'expenses' });
    const right = graph.nodes.filter(({ column }) => column === 1);

    expect(right.at(-1)).toMatchObject({ id: 'out:rest', amount: 2290 });
    expect(selectionOf(graph, 'out:rest')?.detail).toEqual({
      kind: 'categories',
      opens: null,
      items: [
        { categoryId: 'x', name: 'Categoria x', amount: 990 },
        { categoryId: 'y', name: 'Categoria y', amount: 800 },
        { categoryId: 'z', name: 'Categoria z', amount: 500 },
      ],
    });
    const account = buildFlowGraph(data, accountLevel('daily'));

    expect(account.nodes.at(-1)?.id).toBe('out:rest');
  });

  it('lists both accounts of a category, the largest first', () => {
    const graph = buildFlowGraph(flow, { kind: 'expenses' });

    expect(selectionOf(graph, 'out:c1')?.detail).toEqual({
      kind: 'entries',
      type: 'expense',
      categoryId: 'c1',
      accountIds: ['daily', 'main'],
    });
    expect(selectionOf(graph, 'account:main>out:c1')).toEqual({
      title: 'Principal → Categoria c1',
      amount: 700,
      share: 700 / 1200,
      shareOf: 'dos gastos de Principal',
      detail: { kind: 'entries', type: 'expense', categoryId: 'c1', accountIds: ['main'] },
    });
  });
});

describe('buildFlowGraph in bills', () => {
  const DUE = '2026-12-07T03:00:00.000Z';

  it('names each bill by what is known of it', () => {
    const data = {
      ...flow,
      billPayments: [
        cardBill('main', 100, DUE),
        cardBill('daily', 50, DUE),
        cardBill('main', 30, null),
        bill('main', 20),
      ],
    };
    const nodes = buildFlowGraph(data, { kind: 'bills' })
      .nodes.filter(({ id }) => id.startsWith('bill:'))
      .map(({ id, name, amount }) => ({ id, name, amount }));

    expect(nodes).toEqual([
      { id: 'bill:card-a:2026-12-07', name: 'Cartão A · dez', amount: 150 },
      { id: 'bill:card-a:paid:2026-10-05', name: 'Cartão A · 05/10', amount: 30 },
      { id: 'bill:unknown:2026-10-05', name: 'Cartão não identificado · 05/10', amount: 20 },
    ]);
  });

  it('uses the day of São Paulo', () => {
    const data = { ...flow, billPayments: [bill('main', 20, '2026-10-06T02:00:00.000Z')] };

    expect(columns({ kind: 'bills' }, data)).toHaveProperty('bill:unknown:2026-10-05');
  });

  it('never adds a payment without a bill to an identified one', () => {
    const dated = cardBill('main', 100, '2026-10-05T03:00:00.000Z');
    const partial = cardBill('daily', 40, null);
    const build = (billPayments: MoneyFlow['billPayments']) =>
      buildFlowGraph({ ...flow, billPayments }, { kind: 'bills' });
    const graph = build([partial, dated]);

    expect(graph).toEqual(build([dated, partial]));
    expect(selectionOf(graph, 'bill:card-a:2026-10-05')).toMatchObject({
      title: 'Cartão A · out',
      amount: 100,
      detail: { kind: 'bills', payments: [dated] },
    });
    expect(selectionOf(graph, 'bill:card-a:paid:2026-10-05')).toMatchObject({
      title: 'Cartão A · 05/10',
      amount: 40,
      detail: { kind: 'bills', payments: [partial] },
    });
  });
});

const shares = (level: FlowLevel, data = flow) =>
  Object.fromEntries(
    buildFlowGraph(data, level).links.map(({ id, share, shareOf }) => [id, [share, shareOf]])
  );

describe('what each percentage is a share of', () => {
  it('in all, of what came in or of what left the account, already net', () => {
    expect(shares(ALL)).toMatchObject({
      'income>account:main': [13000 / 13100, 'do que entrou'],
      'account:main>account:daily': [6975 / 15375, 'do que saiu de Principal'],
      'account:box>account:daily': [1, 'do que saiu de Caixinha'],
      'account:daily>expenses': [8000 / 8430, 'do que saiu de Diária'],
    });
  });

  it('in income, of the category', () => {
    expect(shares({ kind: 'income' })).toMatchObject({
      'in:salary>account:main': [10000 / 10100, 'de Categoria salary'],
      'in:freelance>account:main': [1, 'de Categoria freelance'],
    });
  });

  it('in expenses, of the spending of the account', () => {
    expect(shares({ kind: 'expenses' })['account:main>out:c1']).toEqual([
      700 / 1200,
      'dos gastos de Principal',
    ]);
  });

  it('in bills, of the bills the account paid', () => {
    expect(shares({ kind: 'bills' })['account:daily>bill:unknown:2026-10-05']).toEqual([
      1,
      'das faturas pagas por Diária',
    ]);
  });

  it('in an account, of all that came in on the left and of all that left on the right', () => {
    const data = shares(accountLevel('daily'));

    expect(data['from:main>account:daily']).toEqual([7000 / 11900, 'do que entrou em Diária']);
    expect(data['in:salary>account:daily']).toEqual([100 / 11900, 'do que entrou em Diária']);
    expect(data['account:daily>to:box']).toEqual([2700 / 11155, 'do que saiu de Diária']);
    expect(data['account:daily>out:rest']).toEqual([1300 / 11155, 'do que saiu de Diária']);
  });

  it('adds up to the whole on each side of an account', () => {
    const { links } = buildFlowGraph(flow, accountLevel('daily'));
    const sum = (side: 'from' | 'to') =>
      links
        .filter((link) => link[side] === 'account:daily')
        .reduce((total, link) => total + link.share, 0);

    expect(sum('to')).toBeCloseTo(1);
    expect(sum('from')).toBeCloseTo(1);
  });

  it('for a selected name, of its column', () => {
    const selected = (level: FlowLevel, id: string) => {
      const found = selectionOf(buildFlowGraph(flow, level), id);
      return [found?.share, found?.shareOf];
    };

    expect(selected({ kind: 'income' }, 'in:salary')).toEqual([10100 / 13100, 'das entradas']);
    expect(selected({ kind: 'expenses' }, 'out:c1')).toEqual([2700 / 9200, 'dos gastos']);
    expect(selected({ kind: 'bills' }, 'bill:unknown:2026-10-05')).toEqual([1, 'das faturas']);
    expect(selected(accountLevel('daily'), 'in:salary')).toEqual([
      100 / 11900,
      'do que entrou em Diária',
    ]);
    expect(selected(accountLevel('daily'), 'out:c1')).toEqual([
      2000 / 11155,
      'do que saiu de Diária',
    ]);
  });
});

describe('selectionOf', () => {
  const graph = buildFlowGraph(flow, ALL);

  it('is null without a link or a category of the graph', () => {
    expect(selectionOf(graph, null)).toBeNull();
    expect(selectionOf(graph, 'account:main>account:box')).toBeNull();
    expect(selectionOf(graph, 'account:main')).toBeNull();
    expect(selectionOf(graph, 'bills')).toBeNull();
  });
});

describe('formatShare', () => {
  it('rounds the share and keeps a word for the tiny ones', () => {
    expect(formatShare(0.454)).toBe('45%');
    expect(formatShare(1)).toBe('100%');
    expect(formatShare(0.004)).toBe('menos de 1%');
  });

  it('only says 100% when it is the whole', () => {
    expect(formatShare(0.999)).toBe('99%');
    expect(formatShare(0.99)).toBe('99%');
  });
});

// Gerador com semente: as propriedades valem para qualquer período, não só para o do exemplo.
const randomFrom = (seed: number) => {
  let state = seed;
  return (limit: number) => {
    state = (state * 48271) % 2147483647;
    return state % limit;
  };
};

const randomFlow = (seed: number): MoneyFlow => {
  const next = randomFrom(seed);
  const checking = Array.from({ length: 1 + next(4) }, (_, i) =>
    account(`acc${i}`, `Conta ${i}`, 'checking', next(5) > 0)
  );
  const boxes = Array.from({ length: next(3) }, (_, i) =>
    account(`box${i}`, `Caixinha ${i}`, 'savings')
  );
  const accounts = [...checking, ...boxes];
  const pick = (list: typeof accounts) => list[next(list.length)].accountId;
  const many = <T>(max: number, make: () => T) => Array.from({ length: next(max) }, make);

  return {
    periodId: 'period',
    accounts,
    income: many(5, () => entry(pick(checking), `i${next(4)}`, 1 + next(500))),
    expenses: many(20, () => entry(pick(checking), `c${next(11)}`, 1 + next(500))),
    transfers: many(14, () => send(pick(accounts), pick(accounts), 100 * (1 + next(5)))),
    billPayments: many(6, () => {
      const day = `2026-10-0${1 + next(3)}T15:00:00.000Z`;
      const payment = bill(pick(checking), 1 + next(500), day);
      if (next(2) === 0) return payment;
      payment.cardId = 'card-a';
      payment.cardName = 'Cartão A';
      if (next(2) === 0) payment.dueDate = day;
      return payment;
    }),
  };
};

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

const sumOf = (list: IWithAmount[]) => list.reduce((sum, item) => sum + item.amount, 0);

const balanceFromInput = (data: MoneyFlow, id: string) =>
  sumOf(data.income.filter((item) => item.accountId === id)) +
  sumOf(data.transfers.filter((item) => item.toAccountId === id)) -
  sumOf(data.transfers.filter((item) => item.fromAccountId === id)) -
  sumOf(data.billPayments.filter((item) => item.accountId === id)) -
  sumOf(data.expenses.filter((item) => item.accountId === id));

const levelsOf = (data: MoneyFlow): FlowLevel[] => [
  ALL,
  { kind: 'income' },
  { kind: 'expenses' },
  { kind: 'bills' },
  ...data.accounts.map(({ accountId }) => accountLevel(accountId)),
];

const reversed = (data: MoneyFlow): MoneyFlow => ({
  periodId: data.periodId,
  accounts: [...data.accounts].reverse(),
  income: [...data.income].reverse(),
  expenses: [...data.expenses].reverse(),
  transfers: [...data.transfers].reverse(),
  billPayments: [...data.billPayments].reverse(),
});

describe('properties over generated flows', () => {
  it('keeps the balance of every account in all', () => {
    for (const seed of SEEDS) {
      const data = randomFlow(seed);
      const { links } = buildFlowGraph(data, ALL);

      for (const { accountId } of data.accounts) {
        const id = `account:${accountId}`;
        const balance =
          sumOf(links.filter((link) => link.to === id)) -
          sumOf(links.filter((link) => link.from === id));

        expect(balance, `seed ${seed}, ${accountId}`).toBe(balanceFromInput(data, accountId));
      }
    }
  });

  it('adds up the expenses level to the total of expenses', () => {
    for (const seed of SEEDS) {
      const data = randomFlow(seed);
      const { links } = buildFlowGraph(data, { kind: 'expenses' });

      expect(sumOf(links), `seed ${seed}`).toBe(sumOf(data.expenses));
    }
  });

  it('only links to the right, with no zero link nor node', () => {
    for (const seed of SEEDS) {
      const data = randomFlow(seed);

      for (const level of levelsOf(data)) {
        const { nodes, links } = buildFlowGraph(data, level);
        const column = new Map(nodes.map((node) => [node.id, node.column]));

        for (const link of links) {
          expect(link.amount, `seed ${seed}`).toBeGreaterThan(0);
          expect(column.get(link.to), `seed ${seed}, ${link.id}`).toBeGreaterThan(
            column.get(link.from)!
          );
        }
        for (const node of nodes) expect(node.amount, `seed ${seed}`).toBeGreaterThan(0);
        expect(new Set(links.map(({ id }) => id)).size).toBe(links.length);
      }
    }
  });

  it('gives the same graph whatever the order of the arrays', () => {
    for (const seed of SEEDS) {
      const data = randomFlow(seed);

      for (const level of levelsOf(data)) {
        expect(buildFlowGraph(reversed(data), level), `seed ${seed}`).toEqual(
          buildFlowGraph(data, level)
        );
      }
    }
  });
});
