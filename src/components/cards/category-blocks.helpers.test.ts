import { describe, expect, it } from 'vitest';
import { CATEGORY_BLOCK_COLOR_PCTS, CATEGORY_BLOCK_TONES } from './category-blocks.constant';
import { buildCategoryBlocks, layoutBlocks } from './category-blocks.helpers';

const rows = (...amounts: number[]) =>
  amounts.map((amount, index) => ({ key: `c${index}`, name: `C${index}`, amount }));

describe('layoutBlocks', () => {
  it('gives each category an area proportional to its amount', () => {
    const rects = layoutBlocks(rows(520, 230, 170, 80), 1.4);

    rects.forEach((rect, index) => {
      const share = [520, 230, 170, 80][index]! / 1000;
      expect((rect.width * rect.height) / 10000).toBeCloseTo(share, 2);
    });
  });

  it('keeps the blocks inside the box without overlap', () => {
    const rects = layoutBlocks(rows(520, 230, 170, 60, 15, 5), 1.4);
    const overlaps = rects.some((a, i) =>
      rects.some(
        (b, j) =>
          i < j &&
          a.x < b.x + b.width - 0.01 &&
          b.x < a.x + a.width - 0.01 &&
          a.y < b.y + b.height - 0.01 &&
          b.y < a.y + a.height - 0.01
      )
    );

    expect(overlaps).toBe(false);
    expect(
      rects.every(
        (r) => r.x >= 0 && r.y >= 0 && r.x + r.width <= 100.01 && r.y + r.height <= 100.01
      )
    ).toBe(true);
  });

  it('uses the whole box for a single category and hides labels that do not fit', () => {
    expect(layoutBlocks(rows(100), 1.4)).toEqual([
      { key: 'c0', x: 0, y: 0, width: 100, height: 100, labelled: true },
    ]);
    expect(layoutBlocks(rows(990, 10), 1.4)[1]!.labelled).toBe(false);
    expect(layoutBlocks([], 1.4)).toEqual([]);
  });
});

describe('buildCategoryBlocks', () => {
  it('only labels a block whose text fits the smallest supported box, of 210 x 150px', () => {
    const blocks = buildCategoryBlocks(rows(599000, 437000, 245000, 102000, 99000, 44000));
    const labelled = blocks.filter((block) => block.labelled);

    expect(labelled.length).toBeGreaterThan(0);
    for (const block of labelled) {
      expect((block.height / 100) * 150).toBeGreaterThanOrEqual(47);
      expect((block.width / 100) * 210).toBeGreaterThanOrEqual(block.amount.length * 7.5 + 18);
    }
  });

  it('gives the strongest shade to the biggest amount, wherever it comes in the list', () => {
    const blocks = buildCategoryBlocks(rows(30000, 10000, 90000));

    expect(blocks.map(({ tone }) => tone)).toEqual([
      CATEGORY_BLOCK_TONES[1],
      CATEGORY_BLOCK_TONES[2],
      CATEGORY_BLOCK_TONES[0],
    ]);
  });

  it('never reads a real expense as 0%', () => {
    expect(buildCategoryBlocks(rows(100000, 400))[1]!.label).toMatch(/^C1, R\$\s4,00, <1%$/);
    expect(buildCategoryBlocks(rows(99500, 500))[1]!.label).toMatch(/^C1, R\$\s5,00, 1%$/);
  });
});

describe('buildCategoryBlocks with a tall box', () => {
  // O menor tem 10% da caixa: pouco em percentual, mas 100 px de altura.
  const uneven = rows(90000, 10000);

  it('keeps the percentage floor by default', () => {
    expect(buildCategoryBlocks(uneven, { width: 280, height: 1000 })[1]!.labelled).toBe(false);
  });

  it('labels by the measured pixels alone when fluid', () => {
    const blocks = buildCategoryBlocks(
      uneven,
      { width: 280, height: 1000 },
      { color: 'red', isFluid: true }
    );

    expect(blocks[1]!.labelled).toBe(true);
  });

  it('still hides the label of a fluid block too small for it', () => {
    const blocks = buildCategoryBlocks(
      uneven,
      { width: 280, height: 200 },
      { color: 'red', isFluid: true }
    );

    expect(blocks[1]!.labelled).toBe(false);
  });
});

describe('buildCategoryBlocks with a measured box', () => {
  const review = rows(599000, 437000, 245000, 102000, 99000, 44000);

  it('labels the largest block only when the measured box has room for it', () => {
    expect(buildCategoryBlocks(review, { width: 210, height: 150 })[0]!.labelled).toBe(false);
    expect(buildCategoryBlocks(review, { width: 520, height: 371 })[0]!.labelled).toBe(true);
  });

  it.each([
    [210, 150],
    [254, 181],
    [294, 210],
    [520, 371],
  ])('only labels blocks whose text fits a %ix%i box', (width, height) => {
    const labelled = buildCategoryBlocks(review, { width, height }).filter(
      (block) => block.labelled
    );

    expect(labelled.length).toBeGreaterThan(0);
    for (const block of labelled) {
      expect((block.height / 100) * height).toBeGreaterThanOrEqual(47);
      expect((block.width / 100) * width).toBeGreaterThanOrEqual(block.amount.length * 7.5 + 18);
    }
  });
});

describe('buildCategoryBlocks with a category colour', () => {
  it('mixes seven tones with the card, the strongest for the biggest amount', () => {
    const blocks = buildCategoryBlocks(rows(100, 700, 600, 500, 400, 300, 200), undefined, {
      color: 'var(--series-1)',
    });

    expect(blocks.map(({ tone }) => tone)).toEqual(Array(7).fill('text-foreground'));
    expect(blocks[1]!.fill).toBe(
      `color-mix(in srgb, var(--series-1) ${CATEGORY_BLOCK_COLOR_PCTS[0]}%, hsl(var(--card)))`
    );
    expect(new Set(blocks.map(({ fill }) => fill)).size).toBe(7);
  });

  it('keeps the weakest tone past the seventh block', () => {
    const blocks = buildCategoryBlocks(rows(8, 7, 6, 5, 4, 3, 2, 1), undefined, {
      color: '#000000',
    });

    expect(blocks[7]!.fill).toBe(blocks[6]!.fill);
  });
});
