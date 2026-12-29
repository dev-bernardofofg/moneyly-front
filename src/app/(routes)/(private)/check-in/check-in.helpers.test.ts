import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type {
  ICheckInFile,
  ImportPreviewItem,
  IImportRowState,
} from '@/types/routes-check-in.type';
import { describe, expect, it } from 'vitest';
import {
  keepFailedValues,
  mergeChecks,
  accountsForFile,
  buildImportPayload,
  checkInReducer,
  checkInStage,
  confirmableFiles,
  createCheckInFile,
  describeImportResult,
  describeOpenBillCheck,
  describePreview,
  isException,
  isOpenException,
  leftOutCount,
  listSalaryRows,
  mergePreview,
  sortCardsFirst,
  spentByCategory,
  summarizeFiles,
  summarizeImport,
  summaryFiles,
} from './check-in.helpers';
import { initialRowState, isUncategorized, toBase64Url } from './import-statement.helpers';

const OUTROS = '88888888-8888-8888-8888-888888888888';
const MERCADO = '99999999-9999-9999-9999-999999999999';
const DUPLICATE_OF = '11111111-1111-1111-1111-111111111111';

const item = (overrides: Partial<ImportPreviewItem>): ImportPreviewItem => ({
  externalId: 'acc:1',
  type: 'expense',
  amount: 2500,
  date: '2026-10-05T03:00:00.000Z',
  title: 'Padaria',
  status: 'new',
  duplicateOf: null,
  transferOf: null,
  salaryOf: null,
  salarySuggested: false,
  savingsAccountId: null,
  suggestedCategoryId: MERCADO,
  suggestionSource: 'rule',
  ...overrides,
});

const categorizedItem = item({});
const uncategorizedItem = item({
  externalId: 'acc:2',
  title: 'BOX CHINA',
  suggestedCategoryId: OUTROS,
  suggestionSource: 'fallback',
});
const possibleDuplicate = item({
  externalId: 'acc:3',
  title: 'Farmácia',
  status: 'possible_duplicate',
  duplicateOf: DUPLICATE_OF,
});
const transferItem = item({
  externalId: 'acc:4',
  type: 'income',
  status: 'transfer',
  suggestionSource: 'fallback',
  transferOf: {
    transactionId: '77777777-7777-7777-7777-777777777777',
    accountId: '66666666-6666-6666-6666-666666666666',
  },
});
const billPayment = item({
  externalId: 'acc:5',
  type: 'income',
  amount: 382200,
  status: 'bill_payment',
  suggestionSource: 'fallback',
});
const importedItem = item({
  externalId: 'acc:6',
  status: 'imported',
  suggestionSource: 'fallback',
});

const preview = (
  items: ImportPreviewItem[],
  overrides: Partial<TransactionImportPreview> = {}
): TransactionImportPreview => ({
  accountId: 'account-1',
  needsAccount: false,
  requiredAccountType: null,
  accountKey: '077:123',
  from: null,
  through: '2026-11-01T03:00:00.000Z',
  bill: null,
  discardedRows: 0,
  items,
  ...overrides,
});

const previewed = (id: string, items: ImportPreviewItem[], overrides = {}) =>
  checkInReducer([createCheckInFile(id, new File([], `${id}.ofx`))], {
    type: 'previewed',
    id,
    preview: preview(items, overrides),
    content: 'conteudo',
    coveredBefore: null,
  })[0]!;

const rowFor = (target: ImportPreviewItem): IImportRowState => initialRowState(target);

const chooseTransfer = (file: ICheckInFile, externalId: string) =>
  checkInReducer([file], { type: 'modeChosen', id: file.id, externalId, mode: 'transfer' })[0]!;

describe('isException', () => {
  it('flags uncategorized rows, possible duplicates and suggested transfers', () => {
    expect(isException(transferItem, rowFor(transferItem))).toBe(true);
    expect(isException(uncategorizedItem, rowFor(uncategorizedItem))).toBe(true);
    expect(isException(possibleDuplicate, rowFor(possibleDuplicate))).toBe(true);
  });

  it('leaves categorized rows, bill payments and imported rows out', () => {
    expect(isException(categorizedItem, rowFor(categorizedItem))).toBe(false);
    expect(isException(billPayment, rowFor(billPayment))).toBe(false);
    expect(isException(importedItem, rowFor(importedItem))).toBe(false);
  });
});

describe('summarizeFiles', () => {
  it('counts files by outcome', () => {
    const ready = previewed('a', [categorizedItem]);
    const withException = previewed('b', [uncategorizedItem]);
    const invalid = checkInReducer([createCheckInFile('c', new File([], 'c.ofx'))], {
      type: 'previewFailed',
      id: 'c',
      error: 'Arquivo inválido',
    })[0]!;

    expect(summarizeFiles([ready, withException, invalid])).toEqual({
      ready: 1,
      review: 1,
      failed: 1,
    });
  });

  it('counts a confirmation failure as failed', () => {
    const file = previewed('a', [categorizedItem]);
    const failed = checkInReducer([file], { type: 'confirmFailed', id: 'a', error: 'Falhou' })[0]!;

    expect(summarizeFiles([failed])).toEqual({ ready: 0, review: 0, failed: 1 });
  });
});

describe('checkInReducer', () => {
  it('asks for the account without rows when the account is unknown', () => {
    const file = previewed('a', [], { accountId: null, needsAccount: true });

    expect(file.status).toBe('needsAccount');
    expect(file.rows).toEqual({});
  });

  it('marks a file without exceptions as ready, even with nothing new', () => {
    expect(previewed('a', [categorizedItem]).status).toBe('ready');
    expect(previewed('b', []).status).toBe('ready');
    expect(previewed('c', [importedItem]).status).toBe('ready');
  });

  it('keeps a row under review after the user categorizes it', () => {
    const file = previewed('a', [uncategorizedItem]);

    const [next] = checkInReducer([file], {
      type: 'categoryChosen',
      id: 'a',
      title: uncategorizedItem.title,
      categoryId: MERCADO,
    });

    expect(next!.rows[uncategorizedItem.externalId]!.categoryId).toBe(MERCADO);
    expect(next!.exceptionIds).toEqual([uncategorizedItem.externalId]);
    expect(next!.status).toBe('review');
  });

  it('applies a chosen category to every row with the same title', () => {
    const twin = { ...uncategorizedItem, externalId: 'acc:9' };
    const file = previewed('a', [uncategorizedItem, twin]);

    const [next] = checkInReducer([file], {
      type: 'categoryChosen',
      id: 'a',
      title: uncategorizedItem.title,
      categoryId: MERCADO,
    });

    expect(next!.rows['acc:9']!.categoryId).toBe(MERCADO);
  });

  it('drops the previous preview when asking again fails', () => {
    const asked = previewed('a', [], { accountId: null, needsAccount: true });

    const [next] = checkInReducer([asked], { type: 'previewFailed', id: 'a', error: 'Falhou' });

    expect(next).toMatchObject({ status: 'failed', preview: null, error: 'Falhou' });
  });

  it('never touches another file', () => {
    const first = previewed('a', [categorizedItem]);
    const second = previewed('b', [uncategorizedItem]);

    const next = checkInReducer([first, second], {
      type: 'confirmFailed',
      id: 'a',
      error: 'Falhou',
    });

    expect(next[0]!.status).toBe('confirmFailed');
    expect(next[1]).toBe(second);
  });
});

describe('mergePreview', () => {
  const choose = (file: ICheckInFile, title: string, categoryId: string) =>
    checkInReducer([file], { type: 'categoryChosen', id: file.id, title, categoryId })[0]!;

  it('keeps the file content so nothing needs re-upload', () => {
    expect(previewed('a', []).content).toBe('conteudo');
  });

  it('keeps a chosen category and takes fresh suggestions for untouched rows', () => {
    const file = choose(
      previewed('a', [uncategorizedItem, categorizedItem]),
      uncategorizedItem.title,
      MERCADO
    );

    const merged = mergePreview(
      file,
      preview([uncategorizedItem, { ...categorizedItem, suggestedCategoryId: OUTROS }])
    );

    expect(merged.rows[uncategorizedItem.externalId]!.categoryId).toBe(MERCADO);
    expect(merged.rows[categorizedItem.externalId]!.categoryId).toBe(OUTROS);
    expect(merged.status).toBe('confirming');
  });

  it('keeps the choice of creating a possible duplicate', () => {
    const file = checkInReducer([previewed('a', [possibleDuplicate])], {
      type: 'modeChosen',
      id: 'a',
      externalId: possibleDuplicate.externalId,
      mode: 'create',
    })[0]!;

    const merged = mergePreview(file, preview([possibleDuplicate]));

    expect(merged.rows[possibleDuplicate.externalId]!.mode).toBe('create');
    expect(merged.status).toBe('confirming');
  });

  it('drops rows that are now imported', () => {
    const file = previewed('a', [uncategorizedItem]);

    const merged = mergePreview(file, preview([{ ...uncategorizedItem, status: 'imported' }]));

    expect(merged.exceptionIds).toEqual([]);
    expect(buildImportPayload(merged).items).toEqual([]);
  });

  it('sends a row that became a transfer back to review', () => {
    const file = previewed('a', [uncategorizedItem]);
    const transfer = {
      ...uncategorizedItem,
      status: 'transfer' as const,
      transferOf: transferItem.transferOf,
    };

    const merged = mergePreview(file, preview([transfer]));

    expect(merged.rows[transfer.externalId]).toMatchObject({ mode: 'create', selected: true });
    expect(merged.exceptionIds).toEqual([transfer.externalId]);
    expect(merged.status).toBe('review');
    expect(buildImportPayload(merged).items[0]).not.toHaveProperty('transferOf');
  });

  it('keeps the transfer chosen by the user while the other side is the same', () => {
    const chosen = chooseTransfer(previewed('a', [transferItem]), transferItem.externalId);

    const merged = mergePreview(chosen, preview([transferItem]));

    expect(merged.status).toBe('confirming');
    expect(buildImportPayload(merged).items[0]).toMatchObject({
      transferOf: transferItem.transferOf!.transactionId,
    });
  });

  it('asks again when the other side of a chosen transfer changes', () => {
    const chosen = chooseTransfer(previewed('a', [transferItem]), transferItem.externalId);
    const moved = {
      ...transferItem,
      transferOf: { ...transferItem.transferOf!, transactionId: 'outra' },
    };

    const merged = mergePreview(chosen, preview([moved]));

    expect(merged.rows[moved.externalId]!.mode).toBe('create');
    expect(merged.status).toBe('review');
  });

  it('never sends a transfer that is gone', () => {
    const file = previewed('a', [transferItem]);
    const gone = { ...transferItem, status: 'new' as const, transferOf: null };

    const merged = mergePreview(file, preview([{ ...gone, suggestionSource: 'rule' }]));

    expect(merged.rows[gone.externalId]!.mode).toBe('create');
    expect(buildImportPayload(merged).items[0]).not.toHaveProperty('transferOf');
    expect(buildImportPayload(merged).items[0]).toMatchObject({ categoryId: MERCADO });
  });

  it('never links to a duplicate that is gone', () => {
    const file = previewed('a', [possibleDuplicate]);
    const gone = { ...possibleDuplicate, status: 'new' as const, duplicateOf: null };

    const merged = mergePreview(file, preview([gone]));

    expect(merged.rows[gone.externalId]!.mode).toBe('create');
    expect(buildImportPayload(merged).items[0]).not.toHaveProperty('duplicateOf');
  });

  it('keeps reviewed rows listed without asking for review again', () => {
    const file = choose(previewed('a', [uncategorizedItem]), uncategorizedItem.title, MERCADO);

    const merged = mergePreview(file, preview([uncategorizedItem]));

    expect(merged.exceptionIds).toEqual([uncategorizedItem.externalId]);
    expect(merged.status).toBe('confirming');
  });

  it('returns to review when the merge finds a new exception', () => {
    const file = previewed('a', [categorizedItem]);
    const duplicate = {
      ...categorizedItem,
      status: 'possible_duplicate' as const,
      duplicateOf: DUPLICATE_OF,
    };

    const merged = mergePreview(file, preview([duplicate]));

    expect(merged.status).toBe('review');
    expect(merged.exceptionIds).toEqual([categorizedItem.externalId]);
    expect(merged.rows[categorizedItem.externalId]!.mode).toBe('link');
    expect(merged.error).toMatch(/Apareceram novas exceções/);
  });
});

describe('sortCardsFirst', () => {
  it('puts card files first and keeps upload order inside each group', () => {
    const checkingA = previewed('a', [], { accountId: 'checking' });
    const cardB = previewed('b', [], { accountId: 'card' });
    const checkingC = previewed('c', [], { accountId: 'checking' });
    const cardD = previewed('d', [], { accountId: 'card' });
    const accounts = [
      { id: 'checking', type: 'checking' },
      { id: 'card', type: 'credit_card' },
    ];

    expect(sortCardsFirst([checkingA, cardB, checkingC, cardD], accounts)).toEqual([
      cardB,
      cardD,
      checkingA,
      checkingC,
    ]);
  });
});

describe('accountsForFile', () => {
  const accounts = [
    { id: 'conta', type: 'checking' },
    { id: 'cartao', type: 'credit_card' },
  ];
  const withRequired = (requiredAccountType: TransactionImportPreview['requiredAccountType']) => ({
    ...createCheckInFile('1', new File([], 'a.pdf')),
    preview: { requiredAccountType } as TransactionImportPreview,
  });

  it('offers only the account type the file accepts', () => {
    expect(accountsForFile(withRequired('checking'), accounts)).toEqual([accounts[0]]);
    expect(accountsForFile(withRequired('credit_card'), accounts)).toEqual([accounts[1]]);
  });

  it('offers every account when the file does not say', () => {
    expect(accountsForFile(withRequired(null), accounts)).toEqual(accounts);
  });
});

describe('confirmableFiles', () => {
  it('takes ready, reviewed and retried files only', () => {
    const ready = previewed('a', [categorizedItem]);
    const review = previewed('b', [uncategorizedItem]);
    const retry = { ...previewed('c', [categorizedItem]), status: 'confirmFailed' as const };
    const others: ICheckInFile[] = [
      previewed('d', [], { accountId: null, needsAccount: true }),
      { ...previewed('e', [categorizedItem]), status: 'done' },
      { ...previewed('f', [categorizedItem]), status: 'failed' },
    ];

    expect(confirmableFiles([ready, review, retry, ...others])).toEqual([ready, review, retry]);
  });

  it('holds a file back when a row has no category to fall back on', () => {
    const withoutOutros = previewed('a', [
      item({ suggestedCategoryId: null, suggestionSource: 'fallback' }),
    ]);

    expect(confirmableFiles([withoutOutros])).toEqual([]);
  });
});

describe('buildImportPayload', () => {
  it('sends rows by mode, bill payments, coverage and the due date', () => {
    const file = chooseTransfer(
      previewed('a', [categorizedItem, possibleDuplicate, transferItem, billPayment, importedItem]),
      transferItem.externalId
    );
    const dueDate = '2026-11-10T03:00:00.000Z';

    const payload = buildImportPayload({
      ...file,
      preview: { ...file.preview!, bill: { dueDate, total: 2500 } },
    });

    expect(payload).toMatchObject({
      accountId: 'account-1',
      accountKey: '077:123',
      through: '2026-11-01T03:00:00.000Z',
      billDueDate: dueDate,
      billTotal: 2500,
      billPayments: [
        { externalId: 'acc:5', type: 'income', amount: 382200, date: billPayment.date },
      ],
    });
    expect(payload.items.map((row) => row.externalId)).toEqual(['acc:1', 'acc:3', 'acc:4']);
    expect(payload.items[0]).toMatchObject({ categoryId: MERCADO });
    expect(payload.items[1]).toMatchObject({ duplicateOf: DUPLICATE_OF });
    expect(payload.items[1]).not.toHaveProperty('categoryId');
    expect(payload.items[2]).toMatchObject({ transferOf: transferItem.transferOf!.transactionId });
  });

  it('leaves the bill total out when the file does not show it', () => {
    const file = previewed('a', [categorizedItem]);
    const bill = { dueDate: '2026-11-10T03:00:00.000Z', total: null };

    const payload = buildImportPayload({ ...file, preview: { ...file.preview!, bill } });

    expect(payload).not.toHaveProperty('billTotal');
  });

  it('sends the period start back with the confirmation', () => {
    const file = previewed('a', [categorizedItem], { from: '2026-10-01T03:00:00.000Z' });

    expect(buildImportPayload(file).from).toBe('2026-10-01T03:00:00.000Z');
  });

  it('leaves the start out when the file has none', () => {
    const file = previewed('a', [categorizedItem], { from: null });

    expect(buildImportPayload(file)).not.toHaveProperty('from');
  });

  it('sends a file with nothing new, so coverage still updates', () => {
    const payload = buildImportPayload(previewed('a', []));

    expect(payload).toMatchObject({ items: [], billPayments: [], accountId: 'account-1' });
    expect(payload).not.toHaveProperty('billDueDate');
  });
});

describe('descriptions', () => {
  it('describes what a file brings', () => {
    expect(describePreview([categorizedItem, transferItem, billPayment, importedItem])).toBe(
      '1 nova · 1 transferência · 1 pagamento de fatura · 1 já importada'
    );
  });

  it('says when there is nothing new', () => {
    expect(describePreview([importedItem])).toBe('Nada novo · 1 já importada');
    expect(describePreview([])).toBe('Nada novo');
  });

  it('says which bill got the informed amount', () => {
    const check = {
      accountId: 'card',
      name: 'Nubank',
      amount: 80000,
      dueDate: '2027-01-02T03:00:00.000Z',
      error: null,
    };

    expect(describeOpenBillCheck(check)).toMatch(
      /^Nubank: fatura aberta que vence 02\/01 atualizada para R\$\s800,00$/
    );
    expect(describeOpenBillCheck({ ...check, error: 'Falhou' })).toBe('Nubank: Falhou');
  });

  it('describes what the import did', () => {
    expect(
      describeImportResult({ created: 2, skipped: 1, billsPaid: 1, transfers: 1, linked: 1 })
    ).toBe('2 transações importadas, 1 já existia, 1 confirmada, 1 transferência, 1 fatura paga');
    expect(
      describeImportResult({ created: 1, skipped: 0, billsPaid: 0, transfers: 0, linked: 0 })
    ).toBe('1 transação importada');
  });
});

describe('import statement helpers', () => {
  it('encodes files as base64url without padding', () => {
    const encoded = toBase64Url(new TextEncoder().encode('<OFX>?>').buffer as ArrayBuffer);

    expect(encoded).toBe('PE9GWD4_Pg');
  });

  it('treats a fallback suggestion as uncategorized until the user changes it', () => {
    expect(
      isUncategorized(uncategorizedItem, {
        selected: true,
        categoryId: OUTROS,
        mode: 'create',
        salary: false,
        salaryTouched: false,
        modeTouched: false,
        categoryTouched: false,
      })
    ).toBe(true);
    expect(
      isUncategorized(uncategorizedItem, {
        selected: true,
        categoryId: MERCADO,
        mode: 'create',
        salary: false,
        salaryTouched: false,
        modeTouched: false,
        categoryTouched: false,
      })
    ).toBe(false);
    expect(
      isUncategorized(categorizedItem, {
        selected: true,
        categoryId: MERCADO,
        mode: 'create',
        salary: false,
        salaryTouched: false,
        modeTouched: false,
        categoryTouched: false,
      })
    ).toBe(false);
  });

  it('includes a matched transfer without choosing the transfer for the user', () => {
    const row = initialRowState(transferItem);

    expect(row).toMatchObject({ selected: true, mode: 'create' });
    expect(isException(transferItem, row)).toBe(true);
  });

  it('selects new rows and rows already in the app, never imported or bill payments', () => {
    const items = [categorizedItem, possibleDuplicate, billPayment, importedItem];

    expect(items.map((row) => initialRowState(row).selected)).toEqual([true, true, false, false]);
    expect(initialRowState(possibleDuplicate).mode).toBe('link');
  });
});

describe('check-in checks', () => {
  it('replaces only the result of the same account', () => {
    const current = [
      { accountId: 'a', error: 'falhou' },
      { accountId: 'b', error: null },
    ];

    expect(mergeChecks(current, [{ accountId: 'a', error: null }])).toEqual([
      { accountId: 'b', error: null },
      { accountId: 'a', error: null },
    ]);
  });

  it('keeps the typed value only for accounts whose save failed', () => {
    const checks = [
      { accountId: 'a', error: 'falhou' },
      { accountId: 'b', error: null },
    ];

    expect(keepFailedValues({ a: '100', b: '200', c: '300' }, checks)).toEqual({
      a: '100',
      c: '300',
    });
  });
});

describe('salary rows', () => {
  const salaryOf = {
    recurringTransactionId: '77777777-7777-7777-7777-777777777777',
    occurrenceDate: '2026-12-06T03:00:00.000Z',
    periodStart: '2026-12-05T03:00:00.000Z',
    periodEnd: '2027-01-05T03:00:00.000Z',
  };
  const income = (externalId: string, amount: number, salarySuggested: boolean) =>
    item({
      externalId,
      type: 'income',
      amount,
      title: 'Pix recebido',
      suggestedCategoryId: MERCADO,
      suggestionSource: 'history',
      salaryOf,
      salarySuggested,
    });
  const pix = income('acc:pix', 944000, true);
  const extra = income('acc:extra', 61727, false);
  const choose = (file: ICheckInFile, externalId: string, salary: boolean) =>
    checkInReducer([file], { type: 'salaryChosen', id: file.id, externalId, salary })[0]!;

  it('starts with the suggested income marked as the salary', () => {
    const file = previewed('a', [pix, extra]);

    expect(
      listSalaryRows([file]).map(({ item: row, checked }) => [row.externalId, checked])
    ).toEqual([
      ['acc:pix', true],
      ['acc:extra', false],
    ]);
  });

  it('sends the salary link only on the marked incomes', () => {
    const file = previewed('a', [pix, extra]);
    const links = (target: ICheckInFile) =>
      buildImportPayload(target).items.map((row) => row.recurringTransactionId);

    expect(links(file)).toEqual([salaryOf.recurringTransactionId, undefined]);
    expect(links(choose(file, 'acc:pix', false))).toEqual([undefined, undefined]);
    expect(links(choose(file, 'acc:extra', true))).toEqual([
      salaryOf.recurringTransactionId,
      salaryOf.recurringTransactionId,
    ]);
  });

  it('keeps what the user chose when the preview is read again', () => {
    const file = choose(previewed('a', [pix, extra]), 'acc:pix', false);

    const merged = mergePreview(file, preview([pix, extra]));

    expect(merged.rows['acc:pix']).toMatchObject({ salary: false });
  });

  it('lists no salary row for a file without incomes near the salary', () => {
    expect(listSalaryRows([previewed('a', [item({})])])).toEqual([]);
  });

  it('treats a preview from an older API as having no salary', () => {
    const { salaryOf: _salaryOf, salarySuggested: _suggested, ...legacy } = pix;
    const file = previewed('a', [legacy as ImportPreviewItem]);

    expect(listSalaryRows([file])).toEqual([]);
    expect(buildImportPayload(file).items[0]!.recurringTransactionId).toBeUndefined();
  });

  it('keeps the box as it was shown when a refreshed preview stops suggesting it', () => {
    const file = previewed('a', [pix, extra]);

    const merged = mergePreview(file, preview([{ ...pix, salarySuggested: false }, extra]));

    expect(merged.rows['acc:pix']).toMatchObject({ salary: true });
  });

  it('marks one salary for an occurrence when two files bring a candidate', () => {
    const smaller = income('inter:pix', 500000, true);
    const add = (files: ICheckInFile[], id: string, items: ImportPreviewItem[]) =>
      checkInReducer([...files, createCheckInFile(id, new File([], `${id}.ofx`))], {
        type: 'previewed',
        id,
        preview: preview(items),
        content: 'conteudo',
        coveredBefore: null,
      });

    const files = add(add([], 'inter', [smaller]), 'nubank', [pix]);

    expect(
      listSalaryRows(files).map(({ item: row, checked }) => [row.externalId, checked])
    ).toEqual([
      ['inter:pix', false],
      ['acc:pix', true],
    ]);
  });

  describe('with two statements for the same occurrence', () => {
    const smaller = income('inter:pix', 500000, true);
    const add = (files: ICheckInFile[], id: string, items: ImportPreviewItem[]) =>
      checkInReducer([...files, createCheckInFile(id, new File([], `${id}.ofx`))], {
        type: 'previewed',
        id,
        preview: preview(items),
        content: 'conteudo',
        coveredBefore: null,
      });
    const checkedOf = (files: ICheckInFile[]) =>
      listSalaryRows(files).map(({ item: row, checked }) => [row.externalId, checked]);

    it('keeps a box the user ticked when another file is previewed later', () => {
      let files = add(add([], 'inter', [smaller]), 'nubank', [pix]);
      files = checkInReducer(files, {
        type: 'salaryChosen',
        id: 'inter',
        externalId: 'inter:pix',
        salary: true,
      });

      files = add(files, 'other', [item({ externalId: 'other:1' })]);

      expect(checkedOf(files)).toEqual([
        ['inter:pix', true],
        ['acc:pix', true],
      ]);
    });

    it('suggests the remaining candidate again when the file with the largest one is removed', () => {
      const files = add(add([], 'inter', [smaller]), 'nubank', [pix]);

      const remaining = checkInReducer(files, { type: 'removed', id: 'nubank' });

      expect(checkedOf(remaining)).toEqual([['inter:pix', true]]);
    });

    it('does not retick a candidate the user unticked when a file is removed', () => {
      let files = add(add([], 'inter', [smaller]), 'nubank', [pix]);
      files = checkInReducer(files, {
        type: 'salaryChosen',
        id: 'inter',
        externalId: 'inter:pix',
        salary: false,
      });

      const remaining = checkInReducer(files, { type: 'removed', id: 'nubank' });

      expect(checkedOf(remaining)).toEqual([['inter:pix', false]]);
    });
  });

  it('lists no salary of a file that was already imported', () => {
    const done = { ...previewed('a', [pix]), status: 'done' as const };

    expect(listSalaryRows([done])).toEqual([]);
  });
});

const chooseModeOf = (file: ICheckInFile, externalId: string, mode: IImportRowState['mode']) =>
  checkInReducer([file], { type: 'modeChosen', id: file.id, externalId, mode })[0]!;

const chooseCategoryOf = (file: ICheckInFile, title: string, categoryId: string) =>
  checkInReducer([file], { type: 'categoryChosen', id: file.id, title, categoryId })[0]!;

const isOpen = (file: ICheckInFile, externalId: string) => {
  const target = file.preview!.items.find((row) => row.externalId === externalId)!;
  return isOpenException(target, file.rows[externalId]!);
};

describe('open exceptions', () => {
  const knownTransfer = item({
    externalId: 'acc:7',
    type: 'income',
    status: 'transfer',
    transferOf: transferItem.transferOf,
  });

  it('starts a suggested transfer as a new row, still open', () => {
    const file = previewed('a', [knownTransfer]);

    expect(file.rows['acc:7']).toMatchObject({
      mode: 'create',
      modeTouched: false,
      categoryTouched: false,
    });
    expect(isOpen(file, 'acc:7')).toBe(true);
  });

  it('closes a refused transfer only when its category is known', () => {
    const file = previewed('a', [knownTransfer, transferItem]);
    const refused = chooseModeOf(chooseModeOf(file, 'acc:7', 'create'), 'acc:4', 'create');

    expect(isOpen(refused, 'acc:7')).toBe(false);
    expect(isOpen(refused, 'acc:4')).toBe(true);
  });

  it('closes an accepted transfer and a linked row', () => {
    const file = previewed('a', [transferItem, possibleDuplicate]);

    expect(isOpen(chooseTransfer(file, 'acc:4'), 'acc:4')).toBe(false);
    expect(isOpen(file, 'acc:3')).toBe(false);
  });

  it('closes a row when the user picks the suggested category on purpose', () => {
    const file = previewed('a', [uncategorizedItem]);
    expect(isOpen(file, 'acc:2')).toBe(true);

    const chosen = chooseCategoryOf(file, uncategorizedItem.title, OUTROS);

    expect(isOpen(chosen, 'acc:2')).toBe(false);
  });

  it('marks every row with the same title as touched', () => {
    const twin = { ...uncategorizedItem, externalId: 'acc:8' };

    const chosen = chooseCategoryOf(
      previewed('a', [uncategorizedItem, twin, categorizedItem]),
      uncategorizedItem.title,
      MERCADO
    );

    expect(Object.values(chosen.rows).map((row) => row.categoryTouched)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('keeps the choices when the preview is read again', () => {
    const file = chooseCategoryOf(
      chooseModeOf(previewed('a', [knownTransfer, uncategorizedItem]), 'acc:7', 'create'),
      uncategorizedItem.title,
      OUTROS
    );

    const merged = mergePreview(file, preview([knownTransfer, uncategorizedItem]));

    expect(isOpen(merged, 'acc:7')).toBe(false);
    expect(isOpen(merged, 'acc:2')).toBe(false);
  });

  it('keeps a category picked on purpose when the next preview suggests another', () => {
    const file = chooseCategoryOf(
      previewed('a', [uncategorizedItem]),
      uncategorizedItem.title,
      OUTROS
    );
    const suggestedAgain = {
      ...uncategorizedItem,
      suggestedCategoryId: MERCADO,
      suggestionSource: 'history' as const,
    };

    const merged = mergePreview(file, preview([suggestedAgain]));

    expect(merged.rows['acc:2']).toMatchObject({ categoryId: OUTROS, categoryTouched: true });
  });

  it('reopens a transfer whose other side changed', () => {
    const file = chooseModeOf(previewed('a', [knownTransfer]), 'acc:7', 'create');
    const otherSide = {
      ...knownTransfer,
      transferOf: { ...knownTransfer.transferOf!, transactionId: 'another' },
    };

    const merged = mergePreview(file, preview([otherSide]));

    expect(isOpen(merged, 'acc:7')).toBe(true);
  });
});

describe('prior coverage', () => {
  it('stores the day from the preview and keeps it when the preview is read again', () => {
    const [file] = checkInReducer([createCheckInFile('a', new File([], 'a.ofx'))], {
      type: 'previewed',
      id: 'a',
      preview: preview([categorizedItem]),
      content: 'conteudo',
      coveredBefore: '2026-09-30',
    });
    expect(file!.coveredBefore).toBe('2026-09-30');

    const [refreshed] = checkInReducer([file!], {
      type: 'refreshed',
      id: 'a',
      preview: preview([categorizedItem]),
    });

    expect(refreshed!.coveredBefore).toBe('2026-09-30');
  });
});

const saved = (file: ICheckInFile): ICheckInFile => ({ ...file, status: 'done' });

describe('summary files', () => {
  const missingCategory = item({ suggestedCategoryId: null, suggestionSource: 'fallback' });
  const files = [
    previewed('ready', [categorizedItem]),
    saved(previewed('saved', [categorizedItem])),
    previewed('missing', [missingCategory]),
    saved(previewed('saved-missing', [missingCategory])),
    previewed('account', [], { accountId: null, needsAccount: true }),
    checkInReducer([createCheckInFile('failed', new File([], 'failed.ofx'))], {
      type: 'previewFailed',
      id: 'failed',
      error: 'Arquivo inválido',
    })[0]!,
    createCheckInFile('reading', new File([], 'reading.ofx')),
  ];

  it('leaves the saved files out of the summary', () => {
    expect(summaryFiles(files).map((file) => file.id)).toEqual(['ready']);
  });

  it('counts the unsaved files that will not be imported', () => {
    expect(leftOutCount(files)).toBe(3);
  });

  it('does not count a file being saved, already in the summary', () => {
    const saving: ICheckInFile = {
      ...previewed('saving', [missingCategory]),
      status: 'confirming',
    };

    expect(summaryFiles([saving])).toHaveLength(1);
    expect(leftOutCount([saving])).toBe(0);
  });
});

describe('two files of the same account with the same line', () => {
  const salary = item({
    externalId: 'salary',
    type: 'income',
    amount: 500000,
    salarySuggested: true,
    salaryOf: {
      recurringTransactionId: 'rec-1',
      occurrenceDate: '2026-10-05T03:00:00.000Z',
      periodStart: '2026-10-05T03:00:00.000Z',
      periodEnd: '2026-11-05T03:00:00.000Z',
    },
  });
  const alone = item({ externalId: 'alone', amount: 700 });
  const shared = [categorizedItem, uncategorizedItem, importedItem, salary];
  const first = previewed('a', shared);
  const second = previewed('b', [...shared, alone]);

  it('counts the line once and the copy as repeated', () => {
    const summary = summarizeImport([first, second]);

    expect(summary).toMatchObject({
      read: 9,
      auto: 3,
      reviewed: 1,
      ignored: 5,
      copies: 4,
      income: 500000,
      expense: 5700,
    });
    expect(summary.auto + summary.reviewed + summary.ignored).toBe(summary.read);
  });

  it('counts the same id twice when the accounts are different', () => {
    const elsewhere = previewed('b', shared, { accountId: 'account-2' });

    expect(summarizeImport([first, elsewhere])).toMatchObject({ copies: 0, expense: 10000 });
  });

  it('offers the salary box of the line once, on the file saved first', () => {
    expect(listSalaryRows([first, second]).map(({ fileId }) => fileId)).toEqual(['a']);
  });

  it('offers it on the other file when the first one is left out', () => {
    const leftOut = previewed('a', [salary, item({ suggestedCategoryId: null })]);

    expect(listSalaryRows([leftOut, second]).map(({ fileId }) => fileId)).toEqual(['b']);
  });
});

describe('spentByCategory', () => {
  const names = new Map([[MERCADO, 'Mercado']]);
  const bakery = item({ externalId: 'spent:1', amount: 2000 });
  const market = item({ externalId: 'spent:2', amount: 3000, title: 'Feira' });
  const unnamed = item({ externalId: 'spent:3', amount: 700, suggestedCategoryId: 'removed' });
  const income = item({ externalId: 'spent:4', type: 'income', title: 'Pix recebido' });
  const sentTransfer = { ...transferItem, type: 'expense' as const };

  it('adds the saved expenses by category name', () => {
    const files = [
      saved(previewed('a', [bakery, unnamed, income, possibleDuplicate])),
      saved(chooseTransfer(previewed('b', [market, sentTransfer]), 'acc:4')),
      previewed('c', [bakery]),
    ];

    expect(spentByCategory(files, names)).toEqual([
      { key: 'Mercado', name: 'Mercado', amount: 5000 },
      { key: 'Outros', name: 'Outros', amount: 700 },
    ]);
  });

  it('has nothing to show before anything is saved', () => {
    expect(spentByCategory([previewed('a', [bakery])], names)).toEqual([]);
  });

  describe('with a transfer accepted from another account of the check-in', () => {
    const sent = item({ externalId: 'sent:1', title: 'Pix enviado' });
    const received = item({
      externalId: 'received:1',
      type: 'income',
      status: 'transfer',
      transferOf: { transactionId: 'saved-now', accountId: 'account-1' },
    });
    const other = (row: ImportPreviewItem) => previewed('other', [row], { accountId: 'account-2' });
    const accepted = (row: ImportPreviewItem = received) =>
      saved(chooseTransfer(other(row), row.externalId));

    it('leaves out the expense that the transfer deleted', () => {
      const files = [saved(previewed('a', [sent, market])), accepted()];

      expect(spentByCategory(files, names)).toEqual([
        { key: 'Mercado', name: 'Mercado', amount: 3000 },
      ]);
    });

    it('leaves out only one of two equal expenses', () => {
      const twin = { ...sent, externalId: 'sent:2' };
      const files = [saved(previewed('a', [sent, twin])), accepted()];

      expect(spentByCategory(files, names)).toEqual([
        { key: 'Mercado', name: 'Mercado', amount: 2500 },
      ]);
    });

    it('leaves out one expense for each accepted transfer', () => {
      const twin = { ...sent, externalId: 'sent:2' };
      const second = { ...received, externalId: 'received:2' };
      const both = chooseTransfer(
        chooseTransfer(
          previewed('other', [received, second], { accountId: 'account-2' }),
          'received:1'
        ),
        'received:2'
      );

      expect(spentByCategory([saved(previewed('a', [sent, twin])), saved(both)], names)).toEqual(
        []
      );
    });

    it('matches up to one day apart, as the import does', () => {
      const account = saved(previewed('a', [sent]));
      const oneDay = accepted({ ...received, date: '2026-10-06T03:00:00.000Z' });
      const overOneDay = accepted({ ...received, date: '2026-10-06T03:00:01.000Z' });

      expect(spentByCategory([account, oneDay], names)).toEqual([]);
      expect(spentByCategory([account, overOneDay], names)).toHaveLength(1);
    });

    it.each([
      { name: 'the transfer was refused', file: saved(other(received)) },
      {
        name: 'the transfer was not saved',
        file: { ...accepted(), status: 'confirmFailed' as const },
      },
      { name: 'the amount is another', file: accepted({ ...received, amount: 2501 }) },
      {
        name: 'the other side is in another account',
        file: accepted({
          ...received,
          transferOf: { transactionId: 'saved-now', accountId: 'account-3' },
        }),
      },
    ])('keeps the expense when $name', ({ file }) => {
      expect(spentByCategory([saved(previewed('a', [sent])), file], names)).toEqual([
        { key: 'Mercado', name: 'Mercado', amount: 2500 },
      ]);
    });
  });
});

describe('checkInStage', () => {
  const ready = previewed('a', [categorizedItem]);
  const missing = previewed('b', [item({ suggestedCategoryId: null })]);
  const withStatus = (status: ICheckInFile['status']): ICheckInFile => ({
    ...createCheckInFile('c', new File([], 'c')),
    status,
  });

  it.each([
    { name: 'no files', files: [], stage: 'upload' },
    { name: 'a file still being read', files: [ready, withStatus('previewing')], stage: 'reading' },
    { name: 'a read file', files: [ready, withStatus('failed')], stage: 'review' },
    { name: 'a file waiting for a category', files: [missing], stage: 'review' },
    { name: 'a file that was not saved', files: [withStatus('confirmFailed')], stage: 'review' },
    { name: 'only a failed file', files: [withStatus('failed')], stage: 'upload' },
    { name: 'only a file with no account', files: [withStatus('needsAccount')], stage: 'upload' },
    {
      name: 'a saved file and one with no account',
      files: [saved(ready), withStatus('needsAccount')],
      stage: 'upload',
    },
  ])('$name: $stage', ({ files, stage }) => {
    expect(checkInStage(files, false)).toBe(stage);
  });

  it('is done as soon as the check-in is finished', () => {
    expect(checkInStage([saved(ready), withStatus('failed')], true)).toBe('done');
  });
});
