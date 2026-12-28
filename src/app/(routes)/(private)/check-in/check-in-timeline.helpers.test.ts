import type { Account } from '@/api/generated/types/Account';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type {
  ICheckInFile,
  ICheckInTimelineRow,
  ImportPreviewItem,
  ITimelineSpan,
} from '@/types/routes-check-in.type';
import { describe, expect, it } from 'vitest';
import {
  accountGap,
  buildTimeline,
  dailyColumns,
  describeMissing,
  fileSpan,
  lastClosing,
  lastImportLabel,
  mergeBoxes,
  subtractSpans,
  timelineTicks,
  timelineWindow,
  toBox,
} from './check-in-timeline.helpers';
import { createCheckInFile } from './check-in.helpers';

const today = '2026-12-07';
const window = timelineWindow(today);

const instant = (day: string) => `${day}T12:00:00.000Z`;

const account = (overrides: Partial<Account>) =>
  ({
    id: 'bank',
    name: 'Banco A',
    type: 'checking',
    isActive: true,
    closingDay: null,
    freshness: 'stale',
    dataThrough: null,
    lastImportFrom: null,
    lastImportThrough: null,
    lastImportDueDate: null,
    ...overrides,
  }) as Account;

const checking = (day: string | null) => {
  if (day === null) return account({ freshness: 'empty' });
  return account({ dataThrough: instant(day) });
};

const card = (day: string, closingDay: number | null, overrides: Partial<Account> = {}) =>
  account({
    id: 'card',
    name: 'Cartão B',
    type: 'credit_card',
    closingDay,
    dataThrough: instant(day),
    ...overrides,
  });

const span = (from: string, through: string): ITimelineSpan => ({ from, through });

const item = (day: string, amount = 1000, status: ImportPreviewItem['status'] = 'new') =>
  ({ externalId: `${day}:${amount}`, date: instant(day), amount, status }) as ImportPreviewItem;

const preview = (overrides: Partial<TransactionImportPreview>) =>
  ({
    accountId: 'bank',
    from: instant('2026-12-03'),
    through: instant('2026-12-07'),
    bill: null,
    items: [],
    ...overrides,
  }) as TransactionImportPreview;

const file = (
  id: string,
  overrides: Partial<TransactionImportPreview> = {},
  extra: Partial<ICheckInFile> = {}
): ICheckInFile => ({
  ...createCheckInFile(id, new File([], `${id}.ofx`)),
  status: 'ready',
  preview: preview(overrides),
  coveredBefore: '2026-11-30',
  ...extra,
});

const box = (from: string, through: string) => toBox(span(from, through), window)!;

const rowOf = (accounts: Account[], files: ICheckInFile[] = []) =>
  buildTimeline({ accounts, files, today })[0]!;

describe('timeline window', () => {
  it('covers 45 days including today', () => {
    expect(window).toEqual({ from: '2026-10-24', through: today });
  });

  it('marks days 1 and 15, away from today', () => {
    expect(timelineTicks(window).map(({ day, label }) => [day, label])).toEqual([
      ['2026-11-01', '1 nov'],
      ['2026-11-15', '15 nov'],
      ['2026-12-01', '1 dez'],
    ]);
    expect(timelineTicks(timelineWindow('2026-12-04')).at(-1)?.day).toBe('2026-11-15');
    expect(timelineTicks(timelineWindow('2026-12-05')).at(-1)?.day).toBe('2026-12-01');
  });

  it('clips a span to the window', () => {
    expect(box('2026-10-01', '2026-10-24')).toEqual({ left: 0, width: 100 / 45 });
    expect(box('2026-10-24', today)).toEqual({ left: 0, width: 100 });
    expect(toBox(span('2026-10-01', '2026-10-23'), window)).toBeNull();
    expect(toBox(span('2026-12-08', '2026-12-09'), window)).toBeNull();
  });
});

describe('mergeBoxes', () => {
  it('joins the overlapping spans of two files, and keeps a hole between them', () => {
    const merged = mergeBoxes([
      { left: 50, width: 10 },
      { left: 10, width: 20 },
      { left: 10, width: 20 },
      { left: 20, width: 15 },
    ]);

    expect(merged).toEqual([
      { left: 10, width: 25 },
      { left: 50, width: 10 },
    ]);
  });
});

describe('lastClosing', () => {
  it('clamps to the last day of a short month', () => {
    expect(lastClosing(31, '2026-11-30')).toBe('2026-11-30');
    expect(lastClosing(31, '2027-02-27')).toBe('2027-01-31');
    expect(lastClosing(31, '2027-02-28')).toBe('2027-02-28');
    expect(lastClosing(29, today)).toBe('2026-11-29');
  });
});

describe('accountGap', () => {
  it('counts the missing days of a checking account', () => {
    expect(accountGap(checking('2026-11-30'), today)).toEqual({
      kind: 'days',
      span: span('2026-12-01', today),
      label: 'faltam 7 dias',
    });
    expect(accountGap(checking('2026-12-06'), today)).toBeNull();
  });

  it('asks for the closed bill of a card', () => {
    expect(accountGap(card('2026-10-28', 29), today)).toEqual({
      kind: 'bill',
      span: span('2026-10-29', '2026-11-28'),
      label: 'fatura fechou em 29/11',
    });
    expect(accountGap(card('2026-11-28', 29), today)).toBeNull();
  });

  it('reads the coverage day in Sao Paulo', () => {
    // 02h UTC ainda é o dia anterior em São Paulo.
    const late = account({ dataThrough: '2026-12-01T02:00:00.000Z' });

    expect(accountGap(late, today)?.label).toBe('faltam 7 dias');
  });

  it('flags an account that was never sent', () => {
    expect(accountGap(checking(null), today)).toEqual({
      kind: 'never',
      span: null,
      label: 'nunca enviado',
    });
  });

  it('relies on freshness for a card without closing day', () => {
    expect(accountGap(card('2026-11-30', null), today)).toEqual({
      kind: 'late',
      span: span('2026-12-01', today),
      label: 'fatura atrasada',
    });
    expect(accountGap(card('2026-11-30', null, { freshness: 'fresh' }), today)).toBeNull();
  });
});

describe('subtractSpans', () => {
  it('keeps what was not taken', () => {
    const week = span('2026-12-01', today);

    expect(subtractSpans(week, [span('2026-12-03', '2026-12-05')])).toEqual([
      span('2026-12-01', '2026-12-02'),
      span('2026-12-06', today),
    ]);
    expect(
      subtractSpans(week, [span('2026-12-04', today), span('2026-11-20', '2026-12-05')])
    ).toEqual([]);
    expect(subtractSpans(week, [span('2026-11-01', '2026-11-10')])).toEqual([week]);
  });
});

describe('fileSpan', () => {
  it('starts after what was already covered', () => {
    const overlapping = file('a', { from: instant('2026-11-01') });

    expect(fileSpan(overlapping)).toEqual(span('2026-12-01', today));
    expect(fileSpan({ ...overlapping, coveredBefore: today })).toBeNull();
    expect(fileSpan({ ...overlapping, preview: null })).toBeNull();
  });

  it('starts a bill one month before its end', () => {
    const bill = { dueDate: instant('2026-12-07'), total: null };
    const sent = file('a', { from: null, bill, through: instant('2026-11-28') });

    expect(fileSpan({ ...sent, coveredBefore: null })).toEqual(span('2026-10-29', '2026-11-28'));
  });

  it('starts a bill at the previous closing around a short month', () => {
    const bill = { dueDate: instant('2027-04-07'), total: null };
    const sent = file(
      'a',
      { accountId: 'card', from: null, bill, through: instant('2027-03-30') },
      { coveredBefore: '2027-02-27' }
    );
    const [row] = buildTimeline({
      accounts: [card('2027-03-30', 31)],
      files: [sent],
      today: '2027-04-05',
    });

    expect(fileSpan(sent)).toEqual(span('2027-02-28', '2027-03-30'));
    expect(row!.missing).toEqual([]);
  });

  it('falls back to the oldest row, then to the end of the file', () => {
    const items = [item('2026-12-05'), item('2026-12-02')];
    const undated = file('a', { from: null, items }, { coveredBefore: null });
    const empty = file('b', { from: null }, { coveredBefore: null });

    expect(fileSpan(undated)).toEqual(span('2026-12-02', today));
    expect(fileSpan(empty)).toEqual(span(today, today));
  });
});

describe('dailyColumns', () => {
  it('sums the new rows of each day inside the window on a square root scale', () => {
    const files = [
      file('a', {
        items: [
          item('2026-12-03', 300),
          item('2026-12-04', 100),
          item('2026-12-04', 900, 'imported'),
          item('2026-06-07', 90000),
        ],
      }),
      file('b', { items: [item('2026-12-03', 100)] }),
    ];

    expect(dailyColumns(files, window)).toEqual([
      { day: '2026-12-03', amount: 400, height: 88, ...box('2026-12-03', '2026-12-03') },
      { day: '2026-12-04', amount: 100, height: 51, ...box('2026-12-04', '2026-12-04') },
    ]);
  });

  it('counts once a row repeated across overlapping files', () => {
    const files = [
      file('a', { items: [item('2026-12-03', 300)] }),
      file('b', { items: [item('2026-12-03', 300), item('2026-12-04', 100)] }),
    ];

    expect(dailyColumns(files, window).map(({ day, amount }) => [day, amount])).toEqual([
      ['2026-12-03', 300],
      ['2026-12-04', 100],
    ]);
  });
});

describe('lastImportLabel', () => {
  // A última importação pode ser de um arquivo antigo: fica atrás da cobertura da conta.
  const older = { lastImportThrough: instant('2026-10-31') };
  const dueDate = { lastImportDueDate: instant('2026-11-07') };

  it('says from which day to export a statement', () => {
    expect(
      lastImportLabel(account({ ...older, ...dueDate, dataThrough: instant('2026-11-30') }))
    ).toBe('último extrato até 30/11');
    expect(lastImportLabel(account(older))).toBe('nenhum extrato ainda');
  });

  it('names the last bill of a card', () => {
    expect(lastImportLabel(card('2026-11-30', 29, { ...older, ...dueDate }))).toBe(
      'última fatura venc. 07/11'
    );
    expect(lastImportLabel(card('2026-11-30', 29, older))).toBe('último extrato até 30/11');
  });

  it('reads days in São Paulo, not in UTC', () => {
    const dataThrough = '2026-12-01T02:59:59.000Z';
    const lastImportDueDate = '2026-11-08T02:59:59.000Z';

    expect(lastImportLabel(account({ dataThrough }))).toBe('último extrato até 30/11');
    expect(lastImportLabel(card('2026-11-30', 29, { lastImportDueDate }))).toBe(
      'última fatura venc. 07/11'
    );
  });
});

describe('buildTimeline', () => {
  it('leaves savings and inactive accounts out', () => {
    const accounts = [
      account({ id: 'savings', type: 'savings' }),
      account({ id: 'closed', isActive: false }),
      checking('2026-11-30'),
    ];

    expect(buildTimeline({ accounts, files: [], today }).map((row) => row.accountId)).toEqual([
      'bank',
    ]);
  });

  it('draws covered and missing days without files', () => {
    const row = rowOf([checking('2026-11-30')]);

    expect(row.covered).toEqual(box('2026-10-24', '2026-11-30'));
    expect(row.filled).toEqual([]);
    expect(row.missing).toEqual([box('2026-12-01', today)]);
    expect(row.files).toEqual([]);
  });

  it('hatches the whole window of an account never sent', () => {
    const row = rowOf([checking(null)]);

    expect(row.covered).toBeNull();
    expect(row.missing).toEqual([box('2026-10-24', today)]);
  });

  it('keeps the hole the file skipped', () => {
    const row = rowOf([checking('2026-11-30')], [file('a')]);

    expect(row.filled).toEqual([box('2026-12-03', today)]);
    expect(row.missing).toEqual([box('2026-12-01', '2026-12-02')]);
    expect(row.gap?.label).toBe('faltam 7 dias');
  });

  it('keeps the previous coverage after the account moves forward', () => {
    const row = rowOf([checking(today)], [file('a', { from: instant('2026-12-01') })]);

    expect(row.covered).toEqual(box('2026-10-24', '2026-11-30'));
    expect(row.filled).toEqual([box('2026-12-01', today)]);
    expect(row.gap?.label).toBe('faltam 7 dias');
  });

  it('takes the oldest coverage among the files of one account', () => {
    const files = [file('a', {}, { coveredBefore: today }), file('b')];
    const rows = buildTimeline({ accounts: [checking(today)], files, today });

    expect(rows).toHaveLength(1);
    expect(rows[0]!.files).toEqual(files);
    expect(rows[0]!.covered).toEqual(box('2026-10-24', '2026-11-30'));
    expect(rowOf([checking(today)], [file('a', {}, { coveredBefore: null })]).covered).toBeNull();
  });

  it('ignores files that were not read into an account', () => {
    const files = [
      file('a', {}, { status: 'previewing' }),
      file('b', {}, { status: 'needsAccount' }),
      file('c', {}, { status: 'failed' }),
      file('d', {}, { preview: null }),
      file('e', { accountId: null }),
    ];

    expect(rowOf([checking('2026-11-30')], files).files).toEqual([]);
  });
});

describe('describeMissing', () => {
  const missing = { gap: { kind: 'never', span: null, label: '' }, files: [] };
  const rows = (...extra: object[]) => extra as ICheckInTimelineRow[];

  it('counts the accounts that still wait for a file', () => {
    expect(describeMissing(rows())).toBe('Tudo em dia');
    expect(
      describeMissing(rows({ ...missing, files: [file('a')] }, { gap: null, files: [] }))
    ).toBe('Tudo em dia');
    expect(describeMissing(rows(missing))).toBe('Falta 1 conta');
    expect(describeMissing(rows(missing, missing, missing))).toBe('Faltam 3 contas');
  });
});
