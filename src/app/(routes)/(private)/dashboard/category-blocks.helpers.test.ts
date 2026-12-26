import { describe, expect, it } from 'vitest';
import { layoutBlocks } from './category-blocks.helpers';

const rows = (...amounts: number[]) =>
  amounts.map((amount, index) => ({ key: `c${index}`, name: `C${index}`, amount, widthPct: 100 }));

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
