import type { IPlacedNode } from '@/types/routes-accounts.type';
import { describe, expect, it } from 'vitest';
import { hasRemovedLine, visibleAmount, visibleName } from './money-flow-chart.helpers';

const plain = (text: string) => text.replaceAll('\u00a0', ' ');

const FONT_SIZE = 10;
const node = (name: string, labelWidth: number, extra: Partial<IPlacedNode> = {}) =>
  ({
    id: 'account:gone',
    name,
    labelWidth,
    labelSide: 'above',
    opens: null,
    ...extra,
  }) as IPlacedNode;
// 5,3 px por caractere no corpo 10: a largura sai do número de caracteres que cabem.
const roomFor = (characters: number) => characters * 5.3 + 1;

describe('visibleAmount', () => {
  it('shortens from one real up', () => {
    expect(plain(visibleAmount(123456, true))).toBe('R$ 1,2 mil');
    expect(plain(visibleAmount(100, true))).toBe('R$ 1');
  });

  it('writes the cents in full under one real', () => {
    expect(plain(visibleAmount(99, true))).toBe('R$ 0,99');
    expect(plain(visibleAmount(4, true))).toBe('R$ 0,04');
  });
});

describe('visibleName', () => {
  it('keeps "(removida)" and shortens the name before it', () => {
    const removed = 'Cooperativa Antiga (removida)';

    expect(visibleName(node(removed, roomFor(20)), FONT_SIZE, false)).toBe('Cooperat… (removida)');
    expect(visibleName(node(removed, roomFor(40)), FONT_SIZE, false)).toBe(removed);
  });

  it('leaves "(removida)" to its own line in a narrow chart or beside a bar', () => {
    const above = node('Cooperativa Antiga (removida)', roomFor(11));
    const beside = node('Cooperativa Antiga (removida)', roomFor(11), { labelSide: 'left' });

    expect(visibleName(above, FONT_SIZE, true)).toBe('Cooperativ…');
    expect(visibleName(beside, FONT_SIZE, false)).toBe('Cooperativ…');
    expect(hasRemovedLine(above, 'above', true)).toBe(true);
    expect(hasRemovedLine(above, 'above', false)).toBe(false);
    expect(hasRemovedLine(beside, 'left', false)).toBe(true);
    expect(hasRemovedLine(node('Principal', roomFor(11)), 'left', true)).toBe(false);
  });

  it('keeps the month of a bill', () => {
    const bill = node('Cartão Azul Internacional · dez', roomFor(16), { id: 'bill:card' });

    expect(visibleName(bill, FONT_SIZE, false)).toBe('Cartão Az… · dez');
  });

  it('cuts any other name at the end', () => {
    expect(visibleName(node('Alimentação', roomFor(6)), FONT_SIZE, false)).toBe('Alime…');
  });
});
