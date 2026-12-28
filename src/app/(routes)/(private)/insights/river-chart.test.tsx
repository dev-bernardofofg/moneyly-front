import type { IRiver } from '@/types/routes-insights.type';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { historyItem } from './insights.fixtures';
import { RiverChart } from './river-chart';
import { RiverLegend } from './river-legend';
import { RiverTable } from './river-table';
import { riverPeriod, riverSeries, riverWith } from './river.fixtures';

let width = 640;

beforeEach(() => {
  width = 640;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        const entry = { contentRect: { width, height: 380 } } as ResizeObserverEntry;
        this.callback([entry], {} as ResizeObserver);
      }
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const river: IRiver = riverWith(
  [
    riverPeriod('setembro', { status: 'partial', total: 50000 }),
    riverPeriod('outubro', {
      status: 'late',
      dataThrough: '2026-11-30T03:00:00.000Z',
      total: 80000,
    }),
    riverPeriod('novembro', { status: 'open', isOpen: true, total: 100000 }),
  ],
  {
    series: [
      riverSeries('food', [30000, 40000, 100000], { name: 'Alimentação' }),
      riverSeries('gone', [20000, 20000, 0], { name: 'Viagem' }),
      riverSeries('others', [1000, 1000, 1000], {
        name: 'Demais',
        categoryIds: ['pets', 'gifts'],
      }),
    ],
    undetailed: [0, 0, 7000],
    upcoming: [0, 0, 9000],
  }
);

// O formatador separa "R$" do número com espaço que não quebra.
const plain = (text: string | null) => (text || '').replaceAll('\u00a0', ' ');
const named = (name: string) => (label: string) => plain(label) === name;
const button = (name: string) => screen.getByRole('button', { name: named(name) });
// O <title> é o nome do bloco; o clique é no grupo ou na faixa que o contém.
const shape = (name: string) =>
  screen.getByText((_, node) => node?.tagName === 'title' && plain(node.textContent) === name)
    .parentElement!;

const ALL_IDS = ['setembro', 'outubro', 'novembro'];

const setupChart = (
  activeSeriesId: string | null = null,
  selectedPeriodId = 'novembro',
  selectableIds = ALL_IDS
) => {
  const handlers = { onSelectSeries: vi.fn(), onSelectPeriod: vi.fn() };
  const view = render(
    <RiverChart
      river={river}
      activeSeriesId={activeSeriesId}
      selectedPeriodId={selectedPeriodId}
      selectableIds={selectableIds}
      {...handlers}
    />
  );
  return { ...handlers, ...view };
};

const lit = (name: string) => shape(name).getAttribute('data-state');

describe('RiverChart: períodos', () => {
  it('cada período é um botão com nome por extenso e o status', () => {
    const { onSelectPeriod } = setupChart();

    const september = button('setembro, R$ 500,00, incompleto');
    button('outubro, R$ 800,00, dados até 30/11');
    const november = button('novembro, R$ 1.000,00, aberto, selecionado');

    expect(september.tagName).toBe('BUTTON');
    expect(september).toHaveAttribute('type', 'button');
    expect(september).toHaveAttribute('aria-pressed', 'false');
    expect(november).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(september);
    expect(onSelectPeriod).toHaveBeenCalledWith('setembro');
  });

  it('escreve o status na coluna', () => {
    setupChart();

    expect(screen.getByText('incompleto')).toBeVisible();
    expect(screen.getByText('aberto')).toBeVisible();
    expect(screen.getByText('30/11', { exact: false })).toBeVisible();
  });
});

describe('RiverChart: nada à vista', () => {
  it('não desenha a área em branco e os períodos continuam escolhendo', () => {
    const empty = riverWith([riverPeriod('outubro', { total: 0 })]);
    const onSelectPeriod = vi.fn();
    render(
      <RiverChart
        river={empty}
        activeSeriesId={null}
        selectedPeriodId="outubro"
        selectableIds={['outubro']}
        onSelectSeries={vi.fn()}
        onSelectPeriod={onSelectPeriod}
      />
    );

    const chart = screen.getByRole('group', { name: 'Gastos por categoria em cada período' });
    expect(Number(chart.getAttribute('height'))).toBeLessThan(100);
    const period = button('outubro, R$ 0,00, selecionado');
    expect(period.style.top).toBe('0px');
    fireEvent.click(period);
    expect(onSelectPeriod).toHaveBeenCalledWith('outubro');
  });
});

describe('RiverChart: período fora do seletor', () => {
  it('vem aria-disabled e o toque não faz nada', () => {
    const { onSelectPeriod } = setupChart(null, 'novembro', ['outubro', 'novembro']);
    const september = button('setembro, R$ 500,00, incompleto');

    fireEvent.click(september);

    expect(september).toHaveAttribute('aria-disabled', 'true');
    expect(button('outubro, R$ 800,00, dados até 30/11')).not.toHaveAttribute('aria-disabled');
    expect(onSelectPeriod).not.toHaveBeenCalled();
  });
});

describe('RiverChart: blocos e faixas', () => {
  it('tocar em bloco ou faixa acende a série', () => {
    const { onSelectSeries } = setupChart();

    fireEvent.click(shape('Alimentação, novembro, R$ 1.000,00'));
    expect(onSelectSeries).toHaveBeenLastCalledWith('food');

    fireEvent.click(shape('Alimentação, de setembro para outubro'));
    expect(onSelectSeries).toHaveBeenLastCalledWith('food');

    fireEvent.click(shape('Não detalhado, novembro, R$ 70,00'));
    expect(onSelectSeries).toHaveBeenLastCalledWith('undetailed');
  });

  it('tocar na série ativa apaga', () => {
    const { onSelectSeries } = setupChart('food');

    fireEvent.click(shape('Alimentação, outubro, R$ 400,00'));

    expect(onSelectSeries).toHaveBeenCalledWith(null);
  });

  it('o previsto não é tocável', () => {
    const { onSelectSeries } = setupChart();
    const upcoming = shape('Previsto, novembro, R$ 90,00');

    fireEvent.click(upcoming);

    expect(onSelectSeries).not.toHaveBeenCalled();
    expect(upcoming.getAttribute('class')).not.toContain('cursor-pointer');
  });

  it('fica fora da ordem do Tab', () => {
    const { container } = setupChart();

    expect(container.querySelector('svg [tabindex]')).toBeNull();
  });

  it('apaga o resto quando há série ativa', () => {
    setupChart('food');

    expect(lit('Alimentação, novembro, R$ 1.000,00')).toBe('lit');
    expect(lit('Demais, novembro, R$ 10,00')).toBe('dimmed');
  });

  it('categoria dobrada em "Demais" acende o bloco "Demais"', () => {
    const { onSelectSeries } = setupChart('gifts');

    expect(lit('Demais, novembro, R$ 10,00')).toBe('lit');
    expect(lit('Alimentação, novembro, R$ 1.000,00')).toBe('dimmed');
    fireEvent.click(shape('Demais, novembro, R$ 10,00'));
    expect(onSelectSeries).toHaveBeenCalledWith(null);
  });

  it.each(['missing', 'upcoming'])('não apaga nada com o id "%s"', (id) => {
    setupChart(id);

    expect(lit('Alimentação, novembro, R$ 1.000,00')).toBe('idle');
    expect(lit('Demais, novembro, R$ 10,00')).toBe('idle');
  });

  it('a transição é só de opacidade e respeita o movimento reduzido', () => {
    setupChart();

    const classes = shape('Alimentação, novembro, R$ 1.000,00').getAttribute('class');
    expect(classes).toContain('transition-opacity');
    expect(classes).toContain('motion-reduce:transition-none');
  });

  it('mostra o esqueleto antes de medir', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { container } = setupChart();

    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('RiverChart: desenho', () => {
  const rectOf = (name: string) => shape(name).querySelector('rect')!;

  it('enche o bloco a 50% no período escolhido e a 32% nos outros', () => {
    setupChart();

    expect(rectOf('Alimentação, novembro, R$ 1.000,00')).toHaveAttribute('fill-opacity', '0.5');
    expect(rectOf('Alimentação, outubro, R$ 400,00')).toHaveAttribute('fill-opacity', '0.32');
  });

  it('traceja o não detalhado e o previsto, sem filete', () => {
    setupChart();

    for (const name of ['Não detalhado, novembro, R$ 70,00', 'Previsto, novembro, R$ 90,00']) {
      expect(rectOf(name)).toHaveAttribute('stroke-dasharray', '4 4');
      expect(rectOf(name).getAttribute('class')).toContain('stroke-muted-foreground');
      expect(shape(name).querySelectorAll('rect')).toHaveLength(1);
    }
    expect(rectOf('Alimentação, novembro, R$ 1.000,00')).not.toHaveAttribute('stroke-dasharray');
  });

  it('acende a faixa da série ativa e apaga as outras', () => {
    setupChart('food');
    const on = shape('Alimentação, de setembro para outubro');
    const off = shape('Demais, de setembro para outubro');

    expect(on).toHaveAttribute('data-state', 'lit');
    expect(off).toHaveAttribute('data-state', 'dimmed');
    expect(on.querySelector('path')!.getAttribute('class')).toContain('opacity-60');
    expect(off.querySelector('path')!.getAttribute('class')).toContain('opacity-5');
    expect(on.querySelector('path')!.getAttribute('class')).toContain(
      'motion-reduce:transition-none'
    );
  });

  it('no celular, o esqueleto já tem a altura do gráfico compacto', () => {
    const desktop = window.innerWidth;
    window.innerWidth = 360;
    vi.stubGlobal('ResizeObserver', undefined);

    const { container } = setupChart();

    expect((container.firstElementChild!.firstElementChild as HTMLElement).style.height).toBe(
      '340px'
    );
    window.innerWidth = desktop;
  });
});

describe('RiverLegend', () => {
  const setupLegend = (activeSeriesId: string | null = null, selectedPeriodId = 'novembro') => {
    const onSelectSeries = vi.fn();
    render(
      <RiverLegend
        river={river}
        activeSeriesId={activeSeriesId}
        selectedPeriodId={selectedPeriodId}
        onSelectSeries={onSelectSeries}
      />
    );
    return onSelectSeries;
  };

  it('tem um botão por série com valor no período escolhido', () => {
    setupLegend();

    const names = screen.getAllByRole('button').map((item) => item.textContent);

    expect(names).toEqual(['Alimentação', 'Demais', 'Não detalhado']);
    button('Alimentação, novembro, R$ 1.000,00');
  });

  it('marca a ativa e apaga ao tocar nela', () => {
    const onSelectSeries = setupLegend('pets');
    const others = button('Demais, novembro, R$ 10,00');

    expect(others).toHaveAttribute('aria-pressed', 'true');
    expect(button('Alimentação, novembro, R$ 1.000,00')).toHaveAttribute('aria-pressed', 'false');
    expect(others.className).toContain('min-h-11');
    fireEvent.click(others);
    expect(onSelectSeries).toHaveBeenCalledWith(null);
  });

  it('mantém a etiqueta da série acesa sem valor no período, para apagá-la', () => {
    const onSelectSeries = setupLegend('gone');

    const names = screen.getAllByRole('button').map((item) => item.textContent);
    const gone = button('Viagem, novembro, R$ 0,00');

    expect(names).toEqual(['Alimentação', 'Viagem', 'Demais', 'Não detalhado']);
    expect(gone).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(gone);
    expect(onSelectSeries).toHaveBeenCalledWith(null);
  });

  it('acende a série tocada', () => {
    const onSelectSeries = setupLegend(null, 'outubro');

    fireEvent.click(button('Viagem, outubro, R$ 200,00'));

    expect(onSelectSeries).toHaveBeenCalledWith('gone');
  });
});

describe('RiverTable', () => {
  it('lista período, entradas, gastos e previsto', () => {
    const history = [
      historyItem(10, { income: 300000, expense: 120000, projectedExpense: 150000 }),
    ];
    render(<RiverTable history={history} />);

    expect(screen.getByText('Ver em tabela')).toBeInTheDocument();
    const [head, row] = screen.getAllByRole('row', { hidden: true });
    const cells = (element: HTMLElement) =>
      Array.from(element.children).map((cell) => plain(cell.textContent));
    expect(cells(head)).toEqual(['Período', 'Entradas', 'Gastos', 'Previsto']);
    expect(cells(row)).toEqual(['05/10 a 04/11', 'R$ 3.000,00', 'R$ 1.200,00', 'R$ 1.500,00']);
    expect(within(row).getAllByRole('cell', { hidden: true })).toHaveLength(4);
  });

  it('não anima a seta com o movimento reduzido', () => {
    const { container } = render(<RiverTable history={[historyItem(10)]} />);

    expect(container.querySelector('summary svg')!.getAttribute('class')).toContain(
      'motion-reduce:transition-none'
    );
  });
});
