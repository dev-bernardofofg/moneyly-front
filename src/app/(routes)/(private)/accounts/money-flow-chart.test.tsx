import type { MoneyFlow } from '@/api/generated/types/MoneyFlow';
import type { FlowLevel } from '@/types/routes-accounts.type';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MoneyFlowChart } from './money-flow-chart';
import { buildFlowGraph } from './money-flow.helpers';

const account = (accountId: string, name: string) => ({
  accountId,
  name,
  type: 'checking' as const,
  isActive: true,
});

const flow: MoneyFlow = {
  periodId: 'period',
  accounts: [account('main', 'Principal'), account('daily', 'Diária')],
  income: [{ accountId: 'main', categoryId: 'salary', name: 'Salário', amount: 15500, count: 1 }],
  expenses: [
    { accountId: 'daily', categoryId: 'food', name: 'Mercado', amount: 6000, count: 1 },
    { accountId: 'main', categoryId: 'home', name: 'Casa', amount: 3200, count: 1 },
  ],
  transfers: [{ fromAccountId: 'main', toAccountId: 'daily', amount: 6975, count: 1 }],
  billPayments: [],
};

let width = 900;
let measures = true;
const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => motionPreference.reduced,
}));

beforeEach(() => {
  width = 900;
  measures = true;
  motionPreference.reduced = false;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        if (!measures) return;
        const entry = { contentRect: { width, height: 340 } } as ResizeObserverEntry;
        this.callback([entry], {} as ResizeObserver);
      }
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const setup = (level: FlowLevel = { kind: 'all' }, selectedId: string | null = null) => {
  const handlers = { onOpen: vi.fn(), onSelect: vi.fn(), onHint: vi.fn() };
  const view = render(
    <MoneyFlowChart
      graph={buildFlowGraph(flow, level)}
      level={level}
      selectedId={selectedId}
      {...handlers}
    />
  );
  return { ...handlers, ...view };
};

// O formatador separa "R$" do número com espaço que não quebra.
const named = (text: string) => ({ name: text.replaceAll('R$ ', 'R$\u00a0') });
const button = (text: string) => screen.getByRole('button', named(text));
const press = (target: Element) => {
  fireEvent.keyDown(target, { key: 'Enter' });
  fireEvent.keyDown(target, { key: ' ' });
};
const LINK = 'Principal para Diária, R$ 69,75';
const HINT = 'Principal → Diária, R$\u00a069,75, 69% do que saiu de Principal';

describe('MoneyFlowChart', () => {
  it('names every node and link as a button', () => {
    setup();

    expect(button('Gastos, R$ 92,00, abrir')).toHaveAttribute('tabindex', '0');
    expect(button('Gastos, R$ 92,00, abrir')).toHaveAttribute('data-flow-node', 'expenses');
    expect(button('Gastos, R$ 92,00, abrir')).not.toHaveAttribute('aria-pressed');
    expect(button(LINK)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByRole('button')).toHaveLength(4 + 4);
  });

  it('does not say the amount that the screen hides', () => {
    setup();

    expect(button('Principal, abrir')).toHaveAttribute('data-flow-node', 'account:main');
  });

  it('walks the nodes column by column before the links', () => {
    setup();
    const order = screen.getAllByRole('button').map((item) => item.getAttribute('aria-label'));

    expect(order.slice(0, 4).map((label) => label!.split(',')[0])).toEqual([
      'Entrou',
      'Principal',
      'Diária',
      'Gastos',
    ]);
    for (const label of order.slice(4)) expect(label).toContain(' para ');
    const extra = screen.getByRole('group').querySelectorAll('[tabindex]');
    expect(extra).toHaveLength(8);
  });

  it('opens a level by click, Enter and Space', () => {
    const { onOpen, onSelect } = setup();
    const node = button('Gastos, R$ 92,00, abrir');

    fireEvent.click(node);
    press(node);

    expect(onOpen.mock.calls).toEqual([
      [{ kind: 'expenses' }],
      [{ kind: 'expenses' }],
      [{ kind: 'expenses' }],
    ]);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('selects a category and a link by click, Enter and Space', () => {
    const { onSelect, onOpen } = setup({ kind: 'expenses' });

    for (const name of ['Mercado, R$ 60,00', 'Diária para Mercado, R$ 60,00']) {
      const item = button(name);
      fireEvent.click(item);
      press(item);
    }

    expect(onSelect.mock.calls).toEqual([
      ...Array(3).fill(['out:food']),
      ...Array(3).fill(['account:daily>out:food']),
    ]);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('selects a link by its ribbon', () => {
    const { onSelect, container } = setup();

    fireEvent.click(container.querySelector('[data-flow-link="account:main>account:daily"]')!);

    expect(onSelect).toHaveBeenCalledWith('account:main>account:daily');
  });

  it('clears the selection when the selected one is chosen again', () => {
    const { onSelect } = setup({ kind: 'expenses' }, 'out:food');
    const node = button('Mercado, R$ 60,00');

    expect(node).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(node);

    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it('dims the other links', () => {
    setup({ kind: 'all' }, 'account:main>account:daily');

    expect(button(LINK)).toHaveAttribute('aria-pressed', 'true');
    expect(button(LINK)).toHaveAttribute('data-dimmed', 'false');
    expect(button('Entrou para Principal, R$ 155,00')).toHaveAttribute('data-dimmed', 'true');
  });

  it('shows only the name of the account of the level, and it is not a button', () => {
    const { container, onSelect, onOpen } = setup({ kind: 'account', accountId: 'daily' });
    const own = container.querySelector('[data-flow-node="account:daily"]')!;

    expect(own).toHaveTextContent(/^Diária$/);
    expect(own).not.toHaveAttribute('role');
    expect(own).not.toHaveAttribute('tabindex');
    expect(own.querySelector('[data-flow-hit]')).toBeNull();
    fireEvent.click(own);

    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('tells a link on focus and on hover, and clears it after', () => {
    const { onHint, container } = setup();

    fireEvent.focus(button(LINK));
    fireEvent.blur(button(LINK));
    const ribbon = container.querySelector('[data-flow-link="account:main>account:daily"]')!;
    fireEvent.pointerEnter(ribbon);
    fireEvent.pointerLeave(ribbon);

    expect(onHint.mock.calls).toEqual([[HINT], [null], [HINT], [null]]);
  });

  it('keeps the month of a bill when its card name is cut', () => {
    width = 298;
    const payment = {
      accountId: 'main',
      date: '2026-12-05T15:00:00.000Z',
      amount: 5000,
      cardId: 'card',
      cardName: 'Cartão de nome muito comprido',
      dueDate: '2026-12-07T03:00:00.000Z',
    };
    const level: FlowLevel = { kind: 'bills' };
    const graph = buildFlowGraph({ ...flow, billPayments: [payment] }, level);

    const { container } = render(
      <MoneyFlowChart
        graph={graph}
        level={level}
        selectedId={null}
        onOpen={vi.fn()}
        onSelect={vi.fn()}
        onHint={vi.fn()}
      />
    );

    expect(container).toHaveTextContent(/Cart[^·]*… · dez/);
  });

  const ribbonOf = (container: HTMLElement, id: string) =>
    container.querySelector(`[data-flow-link="${id}"]`)!;

  it('words the hint by where the money comes from', () => {
    const { onHint, container } = setup();
    fireEvent.pointerEnter(ribbonOf(container, 'income>account:main'));

    expect(onHint).toHaveBeenLastCalledWith(
      'Entrou → Principal, R$\u00a0155,00, 100% do que entrou'
    );
    cleanup();

    const income = setup({ kind: 'income' });
    fireEvent.pointerEnter(ribbonOf(income.container, 'in:salary>account:main'));

    expect(income.onHint).toHaveBeenLastCalledWith(
      'Salário → Principal, R$\u00a0155,00, 100% de Salário'
    );
  });

  it('keeps the hint when the finger is lifted', () => {
    const { onHint, container } = setup();
    const ribbon = ribbonOf(container, 'account:main>account:daily');

    fireEvent.pointerEnter(ribbon, { pointerType: 'touch' });
    fireEvent.pointerLeave(ribbon, { pointerType: 'touch' });

    expect(onHint.mock.calls).toEqual([[HINT]]);
  });

  it('gives the hint back to the focused link when the mouse leaves another', () => {
    const { onHint, container } = setup();
    const other = ribbonOf(container, 'income>account:main');

    fireEvent.focus(button(LINK));
    fireEvent.pointerEnter(other, { pointerType: 'mouse' });
    fireEvent.pointerLeave(other, { pointerType: 'mouse' });

    expect(onHint).toHaveBeenLastCalledWith(HINT);
    fireEvent.blur(button(LINK));
    fireEvent.pointerLeave(other, { pointerType: 'mouse' });

    expect(onHint).toHaveBeenLastCalledWith(null);
  });

  it('is compact when the chart itself is narrow', () => {
    width = 479;
    const { container } = setup();

    expect(container).toHaveTextContent('R$ 155');
    expect(container).not.toHaveTextContent('155,00');
  });

  const removedFlow: MoneyFlow = {
    ...flow,
    accounts: [
      { ...account('main', 'Cooperativa Antiga do Sertão'), isActive: false },
      account('daily', 'Diária'),
    ],
  };
  const removedNode = (level: FlowLevel, id: string) => {
    const { container } = render(
      <MoneyFlowChart
        graph={buildFlowGraph(removedFlow, level)}
        level={level}
        selectedId={null}
        onOpen={vi.fn()}
        onSelect={vi.fn()}
        onHint={vi.fn()}
      />
    );
    const node = container.querySelector(`[data-flow-node="${id}"]`)!;
    return [...node.querySelectorAll('tspan')].map((line) =>
      line.textContent!.replaceAll('\u00a0', ' ')
    );
  };

  it('says on its own line that the account was removed, where the name is short of room', () => {
    width = 298;

    expect(removedNode({ kind: 'expenses' }, 'account:main')).toEqual([
      expect.stringMatching(/^Cooper.*… ›$/),
      '(removida)',
      'R$ 32',
    ]);
    cleanup();
    expect(removedNode({ kind: 'account', accountId: 'main' }, 'account:main')).toEqual([
      expect.stringMatching(/^Cooper.*…$/),
      '(removida)',
    ]);
  });

  it('does the same beside a bar of a wide chart, where the margin is short', () => {
    expect(removedNode({ kind: 'expenses' }, 'account:main')).toEqual([
      expect.stringMatching(/^Cooperativa.*… ›$/),
      '(removida)',
      'R$ 32,00',
    ]);
  });

  it('keeps "(removida)" beside the name where there is room', () => {
    expect(removedNode({ kind: 'all' }, 'account:main')).toEqual([
      expect.stringMatching(/^Cooper.*\(removida\) ›$/),
    ]);
  });

  const smallestTouch = () => {
    const tiny = { accountId: 'main', categoryId: 'tiny', name: 'Bala', amount: 1, count: 1 };
    const { container } = render(
      <MoneyFlowChart
        graph={buildFlowGraph(
          { ...flow, expenses: [...flow.expenses, tiny] },
          { kind: 'expenses' }
        )}
        level={{ kind: 'expenses' }}
        selectedId={null}
        onOpen={vi.fn()}
        onSelect={vi.fn()}
        onHint={vi.fn()}
      />
    );
    const heights = [...container.querySelectorAll('[data-flow-hit]')].map((area) =>
      Number(area.getAttribute('height'))
    );
    return Math.min(...heights);
  };

  it('gives every name 44 px of touch below lg, with the text as it was', () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1023);
    width = 700;

    expect(smallestTouch()).toBeGreaterThanOrEqual(44);
    expect(screen.getByRole('group')).toHaveTextContent('R$ 60,00');
  });

  it('holds the base height until the width is known', () => {
    measures = false;
    const { container } = setup();

    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('.animate-pulse')).toHaveStyle({ height: '340px' });
  });

  const revealOf = (container: HTMLElement) => ({
    clip: container.querySelector<SVGRectElement>('clipPath rect')!,
    names: container.querySelector('[data-flow-node]')!.parentElement!,
  });

  it('reveals the ribbons from the left when a level opens', () => {
    const { clip, names } = revealOf(setup().container);

    expect(clip.style.transform).toContain('scaleX(0)');
    expect(names).toHaveAttribute('opacity', '0');
  });

  it('shows everything at once with reduced motion', () => {
    motionPreference.reduced = true;
    const { clip, names } = revealOf(setup().container);

    expect(clip.style.transform).not.toContain('scaleX(0)');
    expect(names).not.toHaveAttribute('opacity', '0');
  });

  it('does not replay the reveal when only the selection changes', () => {
    const view = setup();
    const before = revealOf(view.container);

    view.rerender(
      <MoneyFlowChart
        graph={buildFlowGraph(flow, { kind: 'all' })}
        level={{ kind: 'all' }}
        selectedId="account:main>account:daily"
        onOpen={view.onOpen}
        onSelect={view.onSelect}
        onHint={view.onHint}
      />
    );

    expect(revealOf(view.container).clip).toBe(before.clip);
    expect(revealOf(view.container).names).toBe(before.names);
  });

  it('shortens the amounts and cuts a long name only on screen', () => {
    width = 330;
    const long = 'Uma categoria de nome muito comprido';
    const expenses = [
      { accountId: 'main', categoryId: 'long', name: long, amount: 710000, count: 1 },
    ];
    const graph = buildFlowGraph({ ...flow, expenses }, { kind: 'expenses' });
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(360);

    const { container } = render(
      <MoneyFlowChart
        graph={graph}
        level={{ kind: 'expenses' }}
        selectedId={null}
        onOpen={vi.fn()}
        onSelect={vi.fn()}
        onHint={vi.fn()}
      />
    );

    expect(button(`${long}, R$ 7.100,00`)).toBeInTheDocument();
    expect(container).toHaveTextContent('R$ 7,1 mil');
    expect(container).toHaveTextContent('…');
    expect(container).not.toHaveTextContent(long);
  });
});
