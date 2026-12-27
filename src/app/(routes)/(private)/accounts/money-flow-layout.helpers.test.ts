import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { FlowLevel, IPlacedLink, IPlacedNode } from '@/types/routes-accounts.type';
import { describe, expect, it } from 'vitest';
import { textWidth } from './money-flow-chart.helpers';
import { labelBlockHeight } from './money-flow-labels.helpers';
import { layoutFlow } from './money-flow-layout.helpers';
import { isLevelAccount } from './money-flow-parts.helpers';
import { buildFlowGraph } from './money-flow.helpers';

const account = (accountId: string, name: string) => ({
  accountId,
  name,
  type: 'checking' as const,
  isActive: true,
});

const entry = (accountId: string, categoryId: string, amount: number) => ({
  accountId,
  categoryId,
  name: `Categoria ${categoryId}`,
  amount,
  count: 1,
});

const send = (fromAccountId: string, toAccountId: string, amount: number) => ({
  fromAccountId,
  toAccountId,
  amount,
  count: 1,
});

const month: MoneyFlow = {
  periodId: 'period',
  accounts: [account('main', 'Principal'), account('daily', 'Diária')],
  income: [entry('main', 'salary', 10000), entry('daily', 'salary', 100)],
  expenses: [
    ...Array.from({ length: 12 }, (_, i) => entry('daily', `c${i}`, 1200 - i * 90)),
    entry('main', 'c0', 500),
    entry('main', 'c1', 1),
  ],
  transfers: [send('main', 'daily', 7000)],
  billPayments: [
    {
      accountId: 'main',
      date: '2026-10-05T15:00:00.000Z',
      amount: 1500,
      cardId: null,
      cardName: null,
      dueDate: null,
    },
  ],
};

const chain: MoneyFlow = {
  periodId: 'period',
  accounts: ['a', 'b', 'c', 'd'].map((id) => account(id, `Conta corrente ${id}`)),
  income: [entry('a', 'salary', 10000)],
  expenses: [entry('d', 'c1', 4000)],
  transfers: [send('a', 'b', 8000), send('b', 'c', 6000), send('c', 'd', 5000)],
  billPayments: [],
};

// Duas contas removidas, uma ao lado da outra, com nomes que não cabem.
const removed: MoneyFlow = {
  ...month,
  accounts: ['main', 'daily'].map((id) => ({
    ...account(id, `Cooperativa Antiga ${id}`),
    isActive: false,
  })),
};

const cases: [string, MoneyFlow, FlowLevel][] = [
  ['all', month, { kind: 'all' }],
  ['expenses', month, { kind: 'expenses' }],
  ['account', month, { kind: 'account', accountId: 'daily' }],
  ['chain', chain, { kind: 'all' }],
  ['removed', removed, { kind: 'all' }],
  ['removed expenses', removed, { kind: 'expenses' }],
  ['removed account', removed, { kind: 'account', accountId: 'daily' }],
];

// Celular, tablet (nomes inteiros, dedo) e computador.
const sizes = [
  { width: 330, compact: true, touch: true },
  { width: 700, compact: false, touch: true },
  { width: 900, compact: false, touch: false },
];
const scenarios = cases.flatMap(([title, flow, level]) =>
  sizes.map((size) => ({ title, flow, level, ...size }))
);

const place = ({ flow, level, width, compact, touch }: (typeof scenarios)[number]) => {
  const graph = buildFlowGraph(flow, level);
  return layoutFlow(graph, { width, compact, touch, labelsAside: level.kind !== 'all' });
};

const ends = (link: IPlacedLink) => {
  const numbers = link.path.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number);
  return { y0: numbers[1], y1: numbers[7] };
};

const byColumn = (nodes: IPlacedNode[]) =>
  [...new Set(nodes.map((node) => node.column))].map((column) =>
    nodes.filter((node) => node.column === column).sort((a, b) => a.slotY - b.slotY)
  );

const isRemoved = (node: IPlacedNode) => node.name.endsWith('(removida)');

const barWidth = (compact: boolean) => (compact ? 10 : 13);

const labelSpan = (node: IPlacedNode, compact: boolean) => {
  const used = Math.min(node.labelWidth, textWidth(node, compact));
  let anchorX = node.x;
  if (node.labelAnchor === 'end') anchorX = node.x + barWidth(compact);
  if (node.labelAnchor === 'middle') anchorX = node.x + barWidth(compact) / 2;
  let left = anchorX;
  if (node.labelAnchor === 'middle') left = anchorX - used / 2;
  if (node.labelAnchor === 'end') left = anchorX - used;
  return { left, right: left + used };
};

describe.each(scenarios)('layoutFlow of $title at $width', (scenario) => {
  const layout = place(scenario);

  it('keeps the spaces of a column apart and inside the height', () => {
    for (const column of byColumn(layout.nodes)) {
      column.forEach((node, index) => {
        expect(node.slotY).toBeGreaterThanOrEqual(0);
        expect(node.slotY + node.slotHeight).toBeLessThanOrEqual(layout.height + 0.01);
        expect(node.y).toBeGreaterThanOrEqual(node.slotY);
        expect(node.y + node.height).toBeLessThanOrEqual(node.slotY + node.slotHeight + 0.01);
        const next = column[index + 1];
        if (next) expect(node.slotY + node.slotHeight).toBeLessThanOrEqual(next.slotY + 0.01);
      });
    }
  });

  it('gives each name room to be touched', () => {
    let minimum = 38;
    if (scenario.touch) minimum = 44;
    for (const node of layout.nodes) expect(node.slotHeight).toBeGreaterThanOrEqual(minimum);
  });

  it('keeps the labels above the nodes apart', () => {
    const above = layout.nodes.filter((node) => node.labelSide === 'above');
    for (const node of above) {
      for (const other of above) {
        if (other.column <= node.column) continue;
        const sameHeight =
          node.y - labelBlockHeight(node, scenario.compact) < other.y &&
          other.y - labelBlockHeight(other, scenario.compact) < node.y;
        if (!sameHeight) continue;
        const right = labelSpan(node, scenario.compact).right;
        expect(right).toBeLessThanOrEqual(labelSpan(other, scenario.compact).left);
      }
    }
  });

  it('draws every link at least 2 px thick and without crossing inside a node', () => {
    const center = (id: string) => {
      const found = layout.nodes.find((node) => node.id === id)!;
      return found.y + found.height / 2;
    };
    for (const link of layout.links) expect(link.thickness).toBeGreaterThanOrEqual(2);

    for (const node of layout.nodes) {
      const sides = [
        { own: 'from', other: 'to', end: 'y0' },
        { own: 'to', other: 'from', end: 'y1' },
      ] as const;
      for (const { own, other, end } of sides) {
        const links = layout.links
          .filter((link) => link[own] === node.id)
          .sort((a, b) => center(a[other]) - center(b[other]));
        links.forEach((link, index) => {
          const top = ends(link)[end];
          expect(top).toBeGreaterThanOrEqual(node.y - 0.01);
          expect(top + link.thickness).toBeLessThanOrEqual(node.y + node.height + 0.01);
          const next = links[index + 1];
          if (next) expect(top + link.thickness).toBeLessThanOrEqual(ends(next)[end] + 0.01);
        });
      }
    }
  });

  it('never gives the same spot to two names', () => {
    const areas = layout.nodes.flatMap((node) => node.hitAreas.map((area) => ({ node, area })));
    for (const { node, area } of areas) {
      for (const other of areas) {
        if (other.node.id === node.id) continue;
        const sideBySide =
          area.x + area.width <= other.area.x + 0.01 ||
          other.area.x + other.area.width <= area.x + 0.01;
        const oneOverTheOther =
          area.y + area.height <= other.area.y + 0.01 ||
          other.area.y + other.area.height <= area.y + 0.01;
        expect(sideBySide || oneOverTheOther).toBe(true);
      }
    }
  });

  it('leaves the ribbons free beside a name above its bar', () => {
    const nodeWidth = barWidth(scenario.compact);
    for (const node of layout.nodes.filter((item) => item.labelSide === 'above')) {
      for (const area of node.hitAreas) {
        // Ao lado da barra é onde as faixas passam: ali só uma tira estreita.
        const besideBar = area.y + area.height > node.y + 0.01;
        if (besideBar) expect(area.width).toBeLessThanOrEqual(nodeWidth + 8);
      }
    }
  });

  it('covers the label and the bar with a tall enough area', () => {
    for (const node of layout.nodes.filter((item) => !isLevelAccount(item))) {
      const top = Math.min(...node.hitAreas.map((area) => area.y));
      const bottom = Math.max(...node.hitAreas.map((area) => area.y + area.height));
      expect(top).toBeLessThanOrEqual(node.y + 0.01);
      expect(bottom).toBeGreaterThanOrEqual(node.y + node.height - 0.01);
      if (scenario.touch) expect(bottom - top).toBeGreaterThanOrEqual(43.99);
    }
  });

  it('has no touch area on the account of the level', () => {
    for (const node of layout.nodes.filter(isLevelAccount)) expect(node.hitAreas).toEqual([]);
  });

  it('uses one scale for every link', () => {
    const [first, second] = [...layout.links].sort((a, b) => b.amount - a.amount);

    expect(first.thickness / second.thickness).toBeCloseTo(first.amount / second.amount);
  });
});

describe('layoutFlow', () => {
  const options = { width: 330, compact: true, touch: true, labelsAside: true };

  it('grows with many categories', () => {
    const graph = buildFlowGraph(month, { kind: 'expenses' });

    expect(layoutFlow(graph, options).height).toBeGreaterThan(340);
  });

  it('keeps the order of the graph in each column', () => {
    const graph = buildFlowGraph(month, { kind: 'expenses' });
    const placed = layoutFlow(graph, options).nodes;

    expect(placed.map(({ id }) => id)).toEqual(graph.nodes.map(({ id }) => id));
    for (const column of byColumn(placed)) {
      expect(column.map(({ id }) => id)).toEqual(
        graph.nodes.filter((node) => node.column === column[0].column).map(({ id }) => id)
      );
    }
  });

  it('puts the names beside the ends and above the account of the level', () => {
    const graph = buildFlowGraph(month, { kind: 'account', accountId: 'daily' });
    const sides = Object.fromEntries(
      layoutFlow(graph, options).nodes.map((node) => [node.id, node.labelSide])
    );

    expect(sides).toMatchObject({
      'from:main': 'left',
      'account:daily': 'above',
      'out:c0': 'right',
    });
  });

  it('uses only the occupied columns', () => {
    const graph = buildFlowGraph({ ...chain, income: [] }, { kind: 'account', accountId: 'd' });
    const onlyOut = buildFlowGraph(
      { ...month, income: [], transfers: [] },
      { kind: 'account', accountId: 'daily' }
    );
    const first = (nodes: IPlacedNode[]) => Math.min(...nodes.map((node) => node.x));

    expect(first(layoutFlow(graph, options).nodes)).toBeGreaterThan(0);
    expect(first(layoutFlow(onlyOut, options).nodes)).toBe(0);
  });

  it('steps the columns of a long chain so each name keeps room', () => {
    const graph = buildFlowGraph(chain, { kind: 'all' });
    const layout = layoutFlow(graph, {
      width: 298,
      compact: true,
      touch: true,
      labelsAside: false,
    });

    for (const node of layout.nodes) {
      expect(node.labelWidth).toBeGreaterThanOrEqual(Math.min(70, textWidth(node, true)));
    }
    for (const node of layout.nodes) {
      expect(node.slotY + node.slotHeight).toBeLessThanOrEqual(layout.height + 0.01);
    }
  });

  it('only makes the names taller for the finger, with the same room for the text', () => {
    const graph = buildFlowGraph(month, { kind: 'expenses' });
    const roomOf = (touch: boolean) =>
      layoutFlow(graph, { width: 700, compact: false, touch, labelsAside: true }).nodes.map(
        ({ id, x, labelWidth, labelSide }) => ({ id, x, labelWidth, labelSide })
      );

    expect(roomOf(true)).toEqual(roomOf(false));
  });

  it('keeps the three lines of a removed account inside its own space', () => {
    const graph = buildFlowGraph(removed, { kind: 'expenses' });
    for (const node of layoutFlow(graph, options).nodes.filter(isRemoved)) {
      expect(node.slotHeight).toBeGreaterThanOrEqual(3 * 15);
    }
  });

  it('gives a name the room its neighbour does not use', () => {
    const graph = buildFlowGraph(month, { kind: 'all' });
    const layout = layoutFlow(graph, {
      width: 298,
      compact: true,
      touch: true,
      labelsAside: false,
    });
    const daily = layout.nodes.find((node) => node.id === 'account:daily')!;

    expect(daily.labelWidth).toBeGreaterThanOrEqual(70);
  });

  it('is empty at the base height without movement', () => {
    expect(layoutFlow({ nodes: [], links: [] }, options)).toEqual({
      height: 340,
      nodes: [],
      links: [],
    });
  });
});
