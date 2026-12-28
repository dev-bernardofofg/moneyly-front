import { estimateTextWidth } from '@/lib/chart';
import type {
  IRiver,
  IRiverBlock,
  IRiverLayout,
  IRiverLayoutInput,
} from '@/types/routes-insights.type';
import { describe, expect, it } from 'vitest';
import {
  AMOUNT_WIDTH_RATIO,
  HEADER_GAP,
  HEADER_HEIGHT,
  HEADER_OVERHANG,
} from './insights.constant';
import { blockText, headerNeed, periodHeader } from './river-labels.helpers';
import { headerSlot, layoutRiver } from './river-layout.helpers';
import { riverPeriod, riverSeries, riverWith } from './river.fixtures';

const MONTHS = ['junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro'];

const riverOf = (count: number, extra: Partial<IRiver> = {}): IRiver => {
  const periods = MONTHS.slice(MONTHS.length - count).map((month) => riverPeriod(month));
  const series = [
    riverSeries(
      'a',
      periods.map(() => 60000)
    ),
    riverSeries(
      'b',
      periods.map(() => 30000)
    ),
  ];
  return riverWith(periods, { series, ...extra });
};

const layout = (river: IRiver, overrides: Partial<IRiverLayoutInput> = {}): IRiverLayout =>
  layoutRiver({
    river,
    width: 640,
    compact: false,
    selectedPeriodId: 'novembro',
    ...overrides,
  });

const blocksOf = (result: IRiverLayout, periodId: string): IRiverBlock[] =>
  result.blocks.filter((block) => block.periodId === periodId);

const bottomOf = (block: IRiverBlock) => block.y + block.height;

describe('layoutRiver: alturas', () => {
  const periods = [riverPeriod('outubro'), riverPeriod('novembro')];

  it('usa a mesma escala em todas as colunas', () => {
    const river = riverWith(periods, { series: [riverSeries('a', [20000, 80000])] });

    const [first, second] = layout(river).blocks;

    expect(second.height / first.height).toBeCloseTo(4);
  });

  it('dá 3 px a um valor positivo pequeno e nenhum bloco ao zero ou negativo', () => {
    const series = [
      riverSeries('a', [900000, 900000]),
      riverSeries('b', [1, 0]),
      riverSeries('c', [-500, -500]),
    ];

    const result = layout(riverWith(periods, { series }));

    expect(blocksOf(result, 'outubro').map((block) => block.seriesId)).toEqual(['a', 'b']);
    expect(blocksOf(result, 'outubro')[1].height).toBe(3);
    expect(blocksOf(result, 'novembro').map((block) => block.seriesId)).toEqual(['a']);
  });

  it('não passa do topo mesmo com muitos blocos de 3 px', () => {
    const series = [
      riverSeries('a', [1000000]),
      ...['b', 'c', 'd', 'e', 'f', 'g'].map((id) => riverSeries(id, [1])),
    ];
    const river = riverWith([riverPeriod('novembro')], {
      series,
      undetailed: [1],
      upcoming: [1],
    });

    const result = layout(river);

    const top = Math.min(...result.blocks.map((block) => block.y));
    expect(top).toBeGreaterThanOrEqual(HEADER_HEIGHT);
    expect(result.columns[0].top).toBe(top);
  });

  it('empilha na mesma ordem, com 2 px de folga e a base alinhada', () => {
    const river = riverOf(3, { undetailed: [0, 10000, 10000], upcoming: [0, 0, 5000] });

    const result = layout(river);

    expect(blocksOf(result, 'novembro').map((block) => block.seriesId)).toEqual([
      'a',
      'b',
      'undetailed',
      'upcoming',
    ]);
    for (const column of result.columns) {
      const blocks = blocksOf(result, column.periodId);
      expect(bottomOf(blocks[0])).toBeCloseTo(result.height);
      blocks.slice(1).forEach((block, index) => {
        expect(blocks[index].y - bottomOf(block)).toBeCloseTo(2);
      });
    }
  });
});

describe('layoutRiver: faixas', () => {
  it('liga só colunas vizinhas em que a série tem valor nas duas', () => {
    const periods = ['setembro', 'outubro', 'novembro'].map((month) => riverPeriod(month));
    const series = [riverSeries('a', [100, 100, 100]), riverSeries('b', [100, 0, 100])];

    const { ribbons } = layout(riverWith(periods, { series }));

    expect(ribbons.map((ribbon) => [ribbon.seriesId, ribbon.fromPeriodId])).toEqual([
      ['a', 'setembro'],
      ['a', 'outubro'],
    ]);
  });

  it('não liga o não detalhado nem o previsto', () => {
    const river = riverOf(2, { undetailed: [500, 500], upcoming: [500, 500] });

    const ids = layout(river).ribbons.map((ribbon) => ribbon.seriesId);

    expect(ids).toEqual(['a', 'b']);
  });

  it('começa na borda de uma coluna e termina na borda da vizinha', () => {
    const result = layout(riverOf(2));
    const [left, right] = result.columns;
    const [ribbon] = result.ribbons;

    expect(ribbon.path.startsWith(`M${left.x + left.width},`)).toBe(true);
    expect(ribbon.path).toContain(` ${right.x},`);
  });

  it('não desenha faixa com um período só', () => {
    expect(layout(riverOf(1)).ribbons).toEqual([]);
  });

  it('fica só com o cabeçalho e sem NaN com todos os totais em zero', () => {
    const periods = ['outubro', 'novembro'].map((month) => riverPeriod(month, { total: 0 }));
    const river = riverWith(periods, { series: [riverSeries('a', [0, 0])] });

    const result = layout(river);

    expect(result.blocks).toEqual([]);
    expect(result.ribbons).toEqual([]);
    expect(result.height).toBe(HEADER_HEIGHT + HEADER_GAP);
    expect(result.columns.every((column) => column.top === result.height)).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/NaN|null/);
  });
});

describe('layoutRiver: colunas', () => {
  const assertInside = (result: IRiverLayout, width: number) => {
    result.columns.forEach((column, index) => {
      expect(column.x).toBeGreaterThanOrEqual(0);
      expect(column.x + column.width).toBeLessThanOrEqual(width + 0.001);
      const next = result.columns[index + 1];
      if (next) expect(column.x + column.width).toBeLessThan(next.x);
    });
  };

  it.each([1, 2, 3])('com %i colunas, todas são largas', (count) => {
    const result = layout(riverOf(count), { width: 320, compact: true });

    expect(result.columns.every((column) => column.wide)).toBe(true);
    assertInside(result, 320);
  });

  it('com 6 colunas, só a escolhida é larga', () => {
    const result = layout(riverOf(6), { selectedPeriodId: 'agosto' });

    const wide = result.columns.filter((column) => column.wide);
    expect(wide.map((column) => column.periodId)).toEqual(['agosto']);
    expect(wide[0].width).toBeGreaterThan(result.columns[0].width);
    assertInside(result, 640);
  });

  it('alarga a última quando o período escolhido não está à vista', () => {
    const result = layout(riverOf(6), { selectedPeriodId: 'outro' });

    expect(result.columns.filter((column) => column.wide)[0].periodId).toBe('novembro');
  });
});

describe('textos dos blocos', () => {
  const text = (overrides: Partial<Parameters<typeof blockText>[0]>) =>
    blockText({
      name: 'Alimentação',
      amount: 123456,
      width: 180,
      height: 40,
      compact: false,
      ...overrides,
    });

  it('só escreve a partir de 15 px de altura', () => {
    expect(text({ height: 14 })).toEqual({ label: null, value: null });
    expect(text({ height: 15 })).toEqual({ label: 'Alimentação', value: '1,2 mil' });
  });

  it('no compacto, o valor ganha a segunda linha a partir de 30 px', () => {
    expect(text({ compact: true, height: 29 })).toEqual({ label: 'Alimentação', value: null });
    expect(text({ compact: true, height: 30 })).toEqual({
      label: 'Alimentação',
      value: '1,2 mil',
    });
  });

  it('corta com reticências o nome que não cabe', () => {
    const { label } = text({ name: 'Assinaturas e serviços', width: 120 });

    expect(label).toMatch(/…$/);
    expect(label!.length).toBeLessThan('Assinaturas e serviços'.length);
  });

  it('não escreve nas colunas estreitas', () => {
    const result = layout(riverOf(6));
    const narrow = result.blocks.filter((block) => block.periodId !== 'novembro');

    expect(narrow.every((block) => block.label === null && block.value === null)).toBe(true);
    expect(blocksOf(result, 'novembro')[0].label).toBe('Categoria a');
  });
});

describe('cabeçalho das colunas', () => {
  const periods = MONTHS.map((month) =>
    riverPeriod(month, {
      total: 12345678,
      status: month === 'setembro' ? 'partial' : month === 'outubro' ? 'late' : null,
      dataThrough: month === 'outubro' ? '2026-11-30T03:00:00.000Z' : null,
    })
  );
  const river = riverWith(periods, {
    series: [
      riverSeries(
        'a',
        periods.map(() => 12345678)
      ),
    ],
  });

  it.each([320, 450, 640, 900])('cabe na faixa de cada coluna com %i px', (width) => {
    const compact = width < 480;
    const result = layout(river, { width, compact });
    let end = 0;

    result.columns.forEach((column, index) => {
      const need = headerNeed({ period: periods[index], wide: column.wide, compact });
      const slot = headerSlot({ columns: result.columns, index, width, need });
      expect(slot.x).toBeGreaterThanOrEqual(end - 0.001);
      end = slot.x + slot.width;
      const header = periodHeader({
        period: periods[index],
        room: slot.width,
        wide: column.wide,
        compact,
      });
      for (const line of [header.name, ...header.status]) {
        expect(estimateTextWidth(line.text, line.size)).toBeLessThanOrEqual(slot.width);
      }
      for (const line of header.amount) {
        const used = estimateTextWidth(line.text, line.size, AMOUNT_WIDTH_RATIO);
        expect(used).toBeLessThanOrEqual(slot.width);
      }
    });
    expect(end).toBeLessThanOrEqual(width + 0.001);
  });

  const slotsOf = (count: number, width: number, need: number) => {
    const { columns } = layout(riverOf(count), { width, compact: width < 480 });
    return columns.map((column, index) => ({
      column,
      slot: headerSlot({ columns, index, width, need }),
    }));
  };

  it.each([
    [3, 640],
    [3, 900],
    [6, 900],
  ])('com %i colunas em %i px, passa pouco da coluna e fica no meio dela', (count, width) => {
    for (const { column, slot } of slotsOf(count, width, 60)) {
      expect(slot.x + slot.width / 2).toBeCloseTo(column.x + column.width / 2);
      expect(column.x - slot.x).toBeLessThanOrEqual(HEADER_OVERHANG + 0.001);
      expect(slot.width).toBeGreaterThanOrEqual(column.width - 0.001);
    }
  });

  it('passa mais da coluna só quando o texto pede e há folga', () => {
    const [, middle] = slotsOf(3, 640, 210);

    expect(middle.slot.width).toBeCloseTo(210);
    expect(middle.slot.x + middle.slot.width / 2).toBeCloseTo(
      middle.column.x + middle.column.width / 2
    );
  });

  it('sai do centro só na borda em que o texto não caberia', () => {
    const slots = slotsOf(6, 450, 70);
    const [first] = slots;
    const last = slots[slots.length - 1];

    expect(first.slot.x).toBe(0);
    expect(first.slot.width).toBeGreaterThan(first.column.width);
    expect(last.slot.x + last.slot.width).toBeLessThanOrEqual(450.001);
    slots.slice(1).forEach(({ slot }, index) => {
      const previous = slots[index].slot;
      expect(slot.x).toBeGreaterThanOrEqual(previous.x + previous.width - 0.001);
    });
  });

  it('escreve por extenso quando cabe e abrevia quando não cabe', () => {
    const texts = (room: number, index: number, wide = true) => {
      const header = periodHeader({ period: periods[index], room, wide, compact: false });
      return [header.name, ...header.amount, ...header.status].map((line) =>
        line.text.replaceAll('\u00a0', ' ')
      );
    };

    expect(texts(200, 4)).toEqual(['outubro', 'R$ 123.456,78', 'dados até 30/11']);
    expect(texts(66, 4, false)).toEqual(['outubro', '123,5 mil', 'dados até', '30/11']);
    expect(texts(48, 3, false)).toEqual(['set', '123', 'mil', 'parcial']);
  });

  it('não chama de parcial um período aberto, por menor que seja a coluna', () => {
    const period = riverPeriod('novembro', { status: 'open', isOpen: true });

    const { status } = periodHeader({ period, room: 24, wide: false, compact: true });

    expect(status.map((line) => line.text)).toEqual(['aberto']);
  });
});
