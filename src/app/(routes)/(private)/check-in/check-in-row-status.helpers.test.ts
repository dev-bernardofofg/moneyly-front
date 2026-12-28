import type { ICheckInFile } from '@/types/routes-check-in.type';
import { describe, expect, it } from 'vitest';
import { importItem, importPreview, readFile, timelineRow } from './check-in.fixtures';
import { describeRow, fileMenuEntries } from './check-in-row-status.helpers';

// O Intl separa "R$" do número com espaço não separável.
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('\u00a0', ' '));

const statusOf = (...files: ICheckInFile[]) => plain(describeRow(timelineRow({ files })));

const DUE = '2026-12-07T15:00:00.000Z';
const BILL_LINE = 'venc. 07/12 · total R$ 100,00';
const billFile = (name: string, amount: number, changes: Partial<ICheckInFile> = {}) =>
  readFile(
    name,
    importPreview([importItem({ amount })], { bill: { dueDate: DUE, total: 10000 } }),
    changes
  );

const RESULT = { created: 3, skipped: 1, linked: 0, transfers: 0, billsPaid: 0 };

describe('describeRow without a file', () => {
  it('says what is missing', () => {
    const gap = { kind: 'days' as const, span: null, label: 'faltam 7 dias' };

    expect(describeRow(timelineRow({ gap }))).toEqual({
      tone: 'warning',
      title: 'faltam 7 dias',
      detail: '',
      income: 0,
      expense: 0,
      notices: [],
    });
  });

  it('says the account is up to date', () => {
    expect(describeRow(timelineRow())).toMatchObject({ tone: 'muted', title: 'em dia' });
  });
});

describe('describeRow with files', () => {
  it('counts what is new, with income, expense and what was already there', () => {
    const file = readFile(
      'a.ofx',
      importPreview([
        importItem({ externalId: '1', amount: 3500 }),
        importItem({ externalId: '2', type: 'income', amount: 90000 }),
        importItem({ externalId: '3', status: 'imported' }),
      ])
    );

    expect(statusOf(file)).toEqual({
      tone: 'plain',
      title: '2 lançamentos',
      detail: '1 já estava aqui',
      income: 90000,
      expense: 3500,
      notices: [],
    });
  });

  it('writes a single entry in the singular, with no detail', () => {
    expect(statusOf(readFile('a.ofx', importPreview([importItem()])))).toMatchObject({
      title: '1 lançamento',
      detail: '',
    });
  });

  it('counts a line of two files once and does not say that the copy was already there', () => {
    const shared = [
      importItem({ externalId: '1', amount: 3500 }),
      importItem({ externalId: '2', type: 'income', amount: 90000 }),
      importItem({ externalId: '3', status: 'imported' }),
    ];
    const alone = importItem({ externalId: '4', amount: 500 });

    expect(
      statusOf(
        readFile('a.ofx', importPreview(shared)),
        readFile('b.ofx', importPreview([...shared, alone]))
      )
    ).toMatchObject({
      title: '3 lançamentos',
      detail: '1 já estava aqui',
      income: 90000,
      expense: 4000,
    });
  });

  it('says nothing is new when every row was already there', () => {
    const items = ['1', '2'].map((externalId) => importItem({ externalId, status: 'imported' }));

    expect(statusOf(readFile('a.ofx', importPreview(items)))).toMatchObject({
      tone: 'plain',
      title: 'Nada novo',
      detail: '2 já estavam aqui',
    });
  });

  it('shows the period of a statement with no movement', () => {
    expect(statusOf(readFile('a.ofx', importPreview([])))).toMatchObject({
      tone: 'plain',
      title: 'Sem movimento',
      detail: '01/12 a 06/12',
    });
    expect(statusOf(readFile('a.ofx', importPreview([], { from: null }))).detail).toBe('até 06/12');
  });

  it('tells how much the bill lacks or exceeds, and still shows when it is due', () => {
    expect(statusOf(billFile('a.pdf', 9000))).toEqual({
      tone: 'warning',
      title: 'Faltam R$ 10,00',
      detail: 'lido R$ 90,00 · fatura R$ 100,00',
      income: 0,
      expense: 0,
      notices: [{ fileId: 'a.pdf', text: BILL_LINE, tone: 'muted' }],
    });
    expect(statusOf(billFile('a.pdf', 12000))).toMatchObject({
      tone: 'warning',
      title: 'Sobram R$ 20,00',
      detail: 'lido R$ 120,00 · fatura R$ 100,00',
    });
  });

  it('accepts a bill that a refund brings to its total', () => {
    const items = [
      importItem({ externalId: '1', amount: 12000 }),
      importItem({ externalId: '2', type: 'income', amount: 2000 }),
      importItem({ externalId: '3', type: 'income', amount: 700, status: 'bill_payment' }),
    ];
    const preview = importPreview(items, { bill: { dueDate: DUE, total: 10000 } });

    expect(statusOf(readFile('a.pdf', preview))).toMatchObject({
      tone: 'plain',
      title: '3 lançamentos',
      notices: [{ text: BILL_LINE }],
    });
  });

  it('shows only the due date of a bill without a total', () => {
    const preview = importPreview([importItem()], { bill: { dueDate: DUE, total: null } });

    expect(statusOf(readFile('a.pdf', preview))).toMatchObject({
      title: '1 lançamento',
      notices: [{ text: 'venc. 07/12' }],
    });
  });

  it('warns about discarded rows, a missing category and an error', () => {
    const preview = importPreview([importItem({ suggestedCategoryId: null })], {
      discardedRows: 2,
    });

    expect(statusOf(readFile('a.ofx', preview, { error: 'Revise de novo.' })).notices).toEqual([
      {
        fileId: 'a.ofx',
        text: '2 linhas do arquivo ficaram de fora por valor ou data inválidos.',
        tone: 'muted',
      },
      {
        fileId: 'a.ofx',
        text: 'Escolha a categoria de todas as linhas para importar este arquivo.',
        tone: 'error',
      },
      { fileId: 'a.ofx', text: 'Revise de novo.', tone: 'error' },
    ]);
  });

  it('shows the saving, saved and failed states', () => {
    const preview = importPreview([importItem()]);

    expect(statusOf(readFile('a.ofx', preview, { status: 'confirming' }))).toMatchObject({
      tone: 'muted',
      title: 'salvando...',
    });
    expect(statusOf(readFile('a.ofx', preview, { status: 'done', result: RESULT }))).toMatchObject({
      tone: 'success',
      title: '✓ salvo',
      detail: '3 transações importadas, 1 já existia',
      notices: [],
    });
    expect(
      statusOf(readFile('a.ofx', preview, { status: 'confirmFailed', error: 'Sem resposta.' }))
    ).toMatchObject({
      tone: 'error',
      title: 'Não foi salvo',
      notices: [{ text: 'Sem resposta.', tone: 'error' }],
    });
  });

  it('puts a failure above a bill that does not match', () => {
    const file = billFile('a.pdf', 9000, { status: 'confirmFailed', error: 'Sem resposta.' });

    expect(statusOf(file)).toMatchObject({ tone: 'error', title: 'Não foi salvo', detail: '' });
    expect(statusOf(file).notices).toContainEqual({
      fileId: 'a.pdf',
      text: 'Faltam R$ 10,00, lido R$ 90,00 · fatura R$ 100,00',
      tone: 'warning',
    });
  });

  it('keeps the bill warning while saving', () => {
    const status = statusOf(billFile('a.pdf', 9000, { status: 'confirming' }));

    expect(status.title).toBe('salvando...');
    expect(status.notices).toContainEqual({
      fileId: 'a.pdf',
      text: 'Faltam R$ 10,00, lido R$ 90,00 · fatura R$ 100,00',
      tone: 'warning',
    });
  });

  it('says the whole bill is missing when no row was read', () => {
    const preview = importPreview([], { bill: { dueDate: DUE, total: 10000 } });

    expect(statusOf(readFile('a.pdf', preview))).toMatchObject({
      tone: 'warning',
      title: 'Faltam R$ 100,00',
      detail: 'lido R$ 0,00 · fatura R$ 100,00',
    });
  });
});

describe('describeRow with two files in the account', () => {
  it('sums both and starts each notice with its file', () => {
    const bill = billFile('a.pdf', 10000);
    const discarded = readFile(
      'b.pdf',
      importPreview([importItem({ externalId: 'b', amount: 500 })], { discardedRows: 1 })
    );

    expect(statusOf(bill, discarded)).toMatchObject({
      title: '2 lançamentos',
      expense: 10500,
      notices: [
        { fileId: 'a.pdf', text: `a.pdf: ${BILL_LINE}` },
        {
          fileId: 'b.pdf',
          text: 'b.pdf: 1 linha do arquivo ficou de fora por valor ou data inválidos.',
        },
      ],
    });
  });

  it('keeps the warning of the second bill that does not match', () => {
    const status = statusOf(billFile('a.pdf', 9000), billFile('b.pdf', 12000));

    expect(status.title).toBe('Faltam R$ 10,00');
    expect(status.detail).toBe('a.pdf: lido R$ 90,00 · fatura R$ 100,00');
    expect(status.notices).toContainEqual({
      fileId: 'b.pdf',
      text: 'b.pdf: Sobram R$ 20,00, lido R$ 120,00 · fatura R$ 100,00',
      tone: 'warning',
    });
  });

  it('keeps the warning of a bill next to a file that was not saved', () => {
    const failed = billFile('a.pdf', 10000, { status: 'confirmFailed', error: 'Sem resposta.' });
    const status = statusOf(failed, billFile('b.pdf', 9000));

    expect(status.title).toBe('Não foi salvo');
    expect(status.notices).toEqual([
      { fileId: 'a.pdf', text: `a.pdf: ${BILL_LINE}`, tone: 'muted' },
      { fileId: 'a.pdf', text: 'a.pdf: Sem resposta.', tone: 'error' },
      { fileId: 'b.pdf', text: `b.pdf: ${BILL_LINE}`, tone: 'muted' },
      {
        fileId: 'b.pdf',
        text: 'b.pdf: Faltam R$ 10,00, lido R$ 90,00 · fatura R$ 100,00',
        tone: 'warning',
      },
    ]);
  });

  it('describes the pending file and says which one is already saved', () => {
    const saved = readFile('a.ofx', importPreview([importItem()]), {
      status: 'done',
      result: RESULT,
    });
    const pending = readFile('b.ofx', importPreview([importItem({ amount: 700 })]));

    const savedNotice = { fileId: 'a.ofx', text: 'a.ofx: ✓ salvo', tone: 'muted' };

    expect(statusOf(saved, pending)).toMatchObject({
      title: '1 lançamento',
      expense: 700,
      notices: [savedNotice],
    });
    expect(
      statusOf(saved, { ...pending, status: 'confirmFailed', error: 'Sem resposta.' })
    ).toMatchObject({
      title: 'Não foi salvo',
      notices: [savedNotice, { text: 'b.ofx: Sem resposta.', tone: 'error' }],
    });
    expect(statusOf(saved, { ...saved, id: 'b.ofx' })).toMatchObject({
      title: '✓ salvo',
      detail: '6 transações importadas, 2 já existiam',
      notices: [],
    });
  });
});

describe('fileMenuEntries', () => {
  const options = [
    { value: 'bank-a', label: 'Banco A' },
    { value: 'bank-b', label: 'Banco B' },
  ];
  const entryOf = (status: ICheckInFile['status']) =>
    fileMenuEntries([readFile('a.ofx', importPreview([importItem()]), { status })], () => options);

  it('moves to the other accounts and removes before saving', () => {
    for (const status of ['ready', 'review'] as const) {
      expect(entryOf(status)).toMatchObject([{ moves: [options[1]], canRemove: true }]);
    }
  });

  it('only removes a file that failed to save', () => {
    expect(entryOf('confirmFailed')).toMatchObject([{ moves: [], canRemove: true }]);
  });

  it('offers nothing while saving or after it', () => {
    expect(entryOf('confirming')).toEqual([]);
    expect(entryOf('done')).toEqual([]);
  });
});
