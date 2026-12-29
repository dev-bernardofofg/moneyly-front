import type { Account } from '@/api/generated/types/Account';
import type {
  PostTransactionsImportBody,
  PostTransactionsImportBodyItemsItem,
} from '@/api/generated/hooks/moneylyAPI.schemas';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type { TransactionImportResult } from '@/api/generated/types/TransactionImportResult';
import type { IRankedCategory } from '@/types/components-cards.type';
import type {
  IAccountIdWithType,
  IAccountWithType,
  CheckInAction,
  ICheckInCheck,
  ICheckInChoiceOption,
  ICheckInConfirmNote,
  ICheckInFile,
  ICheckInPreviewedAction,
  CheckInStage,
  ICheckInProgress,
  IImportException,
  IImportRow,
  ImportPreviewItem,
  IImportRowState,
  ImportSalaryOccurrence,
  IFreeBalanceChange,
  IImportSummary,
  IOpenBillCard,
  IOpenBillCheck,
  ISalaryRow,
  ISavingsCheck,
} from '@/types/routes-check-in.type';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { differenceInMilliseconds, parseISO } from 'date-fns';
import {
  EXCLUDED_FROM_SUMMARY,
  NOTHING_SAVED_NOTE,
  OPEN_ITEMS_NOTE,
  SALARY_DAY_PATTERN,
  TRANSFER_MATCH_WINDOW_MS,
  UNNAMED_CATEGORY_NAME,
} from './check-in.constant';
import { GAP_DAY_PATTERN } from './check-in-timeline.constant';
import { initialRowState, isUncategorized } from './import-statement.helpers';

export const shortDay = (instant: string) =>
  FN_UTILS_DATE.formatInBusinessTZ(instant, GAP_DAY_PATTERN);

export const accountIdOf = (file: ICheckInFile) => {
  if (file.preview?.accountId != null) return file.preview.accountId;
  return '';
};

export const isSupportedFile = (name: string) => /\.(ofx|pdf)$/i.test(name);

// Estorno abate a fatura. O pagamento da fatura anterior não entra na conta.
export const billRowsTotal = (items: ImportPreviewItem[]) =>
  items.reduce((total, item) => {
    if (item.type === 'expense') return total + item.amount;
    if (item.status === 'bill_payment') return total;
    return total - item.amount;
  }, 0);

export const isException = (item: ImportPreviewItem, row: IImportRowState) =>
  item.status === 'possible_duplicate' ||
  item.status === 'transfer' ||
  (item.status === 'new' && isUncategorized(item, row));

export const isOpenException = (item: ImportPreviewItem, row: IImportRowState) => {
  if (item.status === 'transfer' && !row.modeTouched) return true;
  return row.mode === 'create' && item.suggestionSource === 'fallback' && !row.categoryTouched;
};

// Sugestão que o usuário ainda não viu: linha que virou transferência ou trocou de ponta.
const hasUnseenTransfer = (item: ImportPreviewItem, previous: ImportPreviewItem | undefined) =>
  item.status === 'transfer' &&
  previous?.transferOf?.transactionId !== item.transferOf?.transactionId;

export const createCheckInFile = (id: string, source: File): ICheckInFile => ({
  id,
  source,
  content: null,
  status: 'previewing',
  preview: null,
  rows: {},
  exceptionIds: [],
  error: null,
  result: null,
  coveredBefore: null,
});

const applyPreview = (
  file: ICheckInFile,
  { preview, content, coveredBefore }: ICheckInPreviewedAction
): ICheckInFile => {
  const rows = Object.fromEntries(
    preview.items.map((item) => [item.externalId, initialRowState(item)])
  );
  const exceptionIds = preview.items
    .filter((item) => isException(item, rows[item.externalId]!))
    .map((item) => item.externalId);
  const status = preview.needsAccount
    ? 'needsAccount'
    : exceptionIds.length > 0
      ? 'review'
      : 'ready';

  return { ...file, status, preview, content, coveredBefore, rows, exceptionIds, error: null };
};

const mergeRow = (
  item: ImportPreviewItem,
  previous: ImportPreviewItem | undefined,
  row: IImportRowState | undefined
): IImportRowState => {
  const initial = initialRowState(item);
  if (!previous || !row) return initial;

  let previousCategoryId = '';
  if (previous.suggestedCategoryId != null) previousCategoryId = previous.suggestedCategoryId;
  const categoryChosen = row.categoryTouched || row.categoryId !== previousCategoryId;
  // Fora daqui, o modo antigo pode apontar para uma ponta que já não existe.
  let keepsMode = item.status === 'possible_duplicate' && previous.status === item.status;
  if (item.status === 'transfer') keepsMode = !hasUnseenTransfer(item, previous);

  return {
    ...initial,
    categoryId: categoryChosen ? row.categoryId : initial.categoryId,
    mode: keepsMode ? row.mode : initial.mode,
    modeTouched: keepsMode ? row.modeTouched : initial.modeTouched,
    categoryTouched: row.categoryTouched,
    // Vale o que estava na tela: a prévia refeita no meio da confirmação deixa de sugerir a linha
    // quando outro arquivo acabou de gravar o salário. Sem ocorrência por perto, não há o que ligar.
    salary: item.salaryOf ? row.salary : initial.salary,
    salaryTouched: item.salaryOf ? row.salaryTouched : initial.salaryTouched,
  };
};

// Cada arquivo sugere o salário sem saber dos outros: dois extratos com entrada perto da mesma
// ocorrência viriam os dois marcados. Entre as sugestões que o usuário não tocou fica a maior,
// recalculada a cada mudança no lote; a caixa que ele mexeu à mão nunca muda.
const keepOneSuggestedSalary = (files: ICheckInFile[]): ICheckInFile[] => {
  const keyOf = (item: ImportPreviewItem) =>
    `${item.salaryOf!.recurringTransactionId}:${item.salaryOf!.occurrenceDate}`;
  const suggested = (file: ICheckInFile) =>
    selectedItems(file).filter(
      (item) => item.salaryOf && item.salarySuggested && !file.rows[item.externalId]!.salaryTouched
    );

  const largest = new Map<string, number>();
  for (const file of files) {
    for (const item of suggested(file)) {
      const current = largest.get(keyOf(item));
      if (current === undefined || item.amount > current) largest.set(keyOf(item), item.amount);
    }
  }

  const kept = new Set<string>();
  return files.map((file) => {
    const rows = { ...file.rows };
    for (const item of suggested(file)) {
      const key = keyOf(item);
      const isLargest = item.amount === largest.get(key) && !kept.has(key);
      if (isLargest) kept.add(key);
      rows[item.externalId] = { ...rows[item.externalId]!, salary: isLargest };
    }
    return { ...file, rows };
  });
};

// Roda durante a confirmação, sobre a prévia refeita depois de outro arquivo entrar no banco.
export const mergePreview = (
  file: ICheckInFile,
  preview: TransactionImportPreview
): ICheckInFile => {
  const previousItems = new Map(file.preview?.items.map((item) => [item.externalId, item]));
  const unseen = new Set(
    preview.items
      .filter((item) => hasUnseenTransfer(item, previousItems.get(item.externalId)))
      .map((item) => item.externalId)
  );
  const reviewed = new Set(file.exceptionIds.filter((id) => !unseen.has(id)));
  const rows = Object.fromEntries(
    preview.items.map((item) => [
      item.externalId,
      mergeRow(item, previousItems.get(item.externalId), file.rows[item.externalId]),
    ])
  );
  const exceptionIds = preview.items
    .filter(
      (item) =>
        isException(item, rows[item.externalId]!) ||
        (item.status === 'new' && reviewed.has(item.externalId))
    )
    .map((item) => item.externalId);
  const awaitsReview = exceptionIds.some((id) => !reviewed.has(id));

  return {
    ...file,
    preview,
    rows,
    exceptionIds,
    status: awaitsReview ? 'review' : 'confirming',
    error: awaitsReview
      ? 'Apareceram novas exceções depois de importar os outros arquivos. Revise e importe de novo.'
      : null,
  };
};

// Mesma descrição = mesmo estabelecimento: a escolha vale para todas as linhas iguais.
const applyCategory = (file: ICheckInFile, title: string, categoryId: string): ICheckInFile => {
  const rows = { ...file.rows };
  let items: ImportPreviewItem[] = [];
  if (file.preview?.items != null) items = file.preview.items;
  for (const item of items) {
    if (item.title === title && item.status !== 'imported') {
      rows[item.externalId] = { ...rows[item.externalId]!, categoryId, categoryTouched: true };
    }
  }
  return { ...file, rows };
};

export const checkInReducer = (files: ICheckInFile[], action: CheckInAction): ICheckInFile[] => {
  if (action.type === 'added') return [...files, ...action.files];
  if (action.type === 'reset') return [];
  if (action.type === 'removed') {
    return keepOneSuggestedSalary(files.filter((file) => file.id !== action.id));
  }

  const update = (patch: (file: ICheckInFile) => ICheckInFile) =>
    files.map((file) => (file.id === action.id ? patch(file) : file));

  switch (action.type) {
    case 'previewing':
      return update((file) => ({ ...file, status: 'previewing', error: null }));
    case 'previewed':
      return keepOneSuggestedSalary(update((file) => applyPreview(file, action)));
    case 'refreshed':
      return update((file) => mergePreview(file, action.preview));
    case 'previewFailed':
      return update((file) => ({
        ...file,
        status: 'failed',
        preview: null,
        rows: {},
        exceptionIds: [],
        error: action.error,
      }));
    case 'categoryChosen':
      return update((file) => applyCategory(file, action.title, action.categoryId));
    case 'modeChosen':
      return update((file) => ({
        ...file,
        rows: {
          ...file.rows,
          [action.externalId]: {
            ...file.rows[action.externalId]!,
            mode: action.mode,
            modeTouched: true,
          },
        },
      }));
    case 'salaryChosen':
      return update((file) => ({
        ...file,
        rows: {
          ...file.rows,
          [action.externalId]: {
            ...file.rows[action.externalId]!,
            salary: action.salary,
            salaryTouched: true,
          },
        },
      }));
    case 'confirming':
      return update((file) => ({ ...file, status: 'confirming', error: null }));
    case 'confirmed':
      return update((file) => ({ ...file, status: 'done', result: action.result }));
    case 'confirmFailed':
      return update((file) => ({ ...file, status: 'confirmFailed', error: action.error }));
  }
};

export const summarizeFiles = (files: ICheckInFile[]) => ({
  ready: files.filter((file) => file.status === 'ready').length,
  review: files.filter((file) => file.status === 'review').length,
  failed: files.filter((file) => file.status === 'failed' || file.status === 'confirmFailed')
    .length,
});

const selectedItems = ({ preview, rows }: ICheckInFile) => {
  let items: ImportPreviewItem[] = [];
  if (preview?.items != null) items = preview.items;
  return items.filter((item) => rows[item.externalId]?.selected);
};

// Sem "Outros" cadastrada a sugestão vem nula, e o back recusa linha nova sem categoria.
export const hasMissingCategory = (file: ICheckInFile) =>
  selectedItems(file).some((item) => {
    const row = file.rows[item.externalId]!;
    return row.mode === 'create' && !row.categoryId;
  });

export const confirmableFiles = (files: ICheckInFile[]) =>
  files.filter(
    (file) =>
      ['ready', 'review', 'confirmFailed'].includes(file.status) && !hasMissingCategory(file)
  );

// Arquivo com erro ou sem conta não trava os demais: só fica de fora do resumo.
const includedFiles = (files: ICheckInFile[]) =>
  files.filter(
    (file) =>
      file.preview !== null &&
      !EXCLUDED_FROM_SUMMARY.includes(file.status) &&
      !(file.status !== 'done' && file.status !== 'confirming' && hasMissingCategory(file))
  );

export const summaryFiles = (files: ICheckInFile[]) =>
  includedFiles(files).filter((file) => file.status !== 'done');

export const leftOutCount = (files: ICheckInFile[]) =>
  files.filter(
    (file) =>
      file.status !== 'done' &&
      file.status !== 'confirming' &&
      (file.status === 'needsAccount' || file.status === 'failed' || hasMissingCategory(file))
  ).length;

export const describeConfirmNote = ({ files, openCount, importing }: ICheckInConfirmNote) => {
  const notes: string[] = [];
  const leftOut = leftOutCount(files);
  if (leftOut === 1) notes.push('1 arquivo fica de fora.');
  if (leftOut > 1) notes.push(`${leftOut} arquivos ficam de fora.`);
  if (openCount > 0) notes.push(OPEN_ITEMS_NOTE);
  // Gravando, ou depois de uma falha parcial, parte do lote já está salva.
  if (!importing && !files.some((file) => file.status === 'done')) notes.push(NOTHING_SAVED_NOTE);
  return notes.join(' ');
};

const describeBalance = ({ before, after }: IFreeBalanceChange) => {
  if (after === null) return 'Importação concluída, mas não foi possível atualizar o Saldo Livre.';
  const total = FN_UTILS_NUMBERS.formatCurrency(after.total);
  if (before === null) return `Saldo Livre depois ${total}.`;
  return `Saldo Livre antes ${FN_UTILS_NUMBERS.formatCurrency(before)}, depois ${total}.`;
};

export const describeProgress = ({ files, importing, finished, balance }: ICheckInProgress) => {
  if (finished && balance) return `Check-in concluído. ${describeBalance(balance)}`;
  if (importing) return 'Importando arquivos...';
  if (files.some((file) => file.status === 'previewing')) return 'Lendo arquivos...';
  if (files.length === 0) return '';

  const { ready, review, failed } = summarizeFiles(files);
  return `Prontos: ${ready} · Para revisar: ${review} · Com erro: ${failed}`;
};

const savedRows = (files: ICheckInFile[]): IImportRow[] =>
  files
    .filter(({ status }) => status === 'done')
    .flatMap((file) =>
      selectedItems(file).map((item) => ({ file, item, row: file.rows[item.externalId]! }))
    );

const isOtherSide = ({ file, item }: IImportRow, received: ImportPreviewItem) => {
  const gap = differenceInMilliseconds(parseISO(item.date), parseISO(received.date));
  return (
    accountIdOf(file) === received.transferOf?.accountId &&
    item.amount === received.amount &&
    Math.abs(gap) <= TRANSFER_MATCH_WINDOW_MS
  );
};

// Só o que virou gasto novo: vínculo e transferência não mudam o que foi gasto.
export const spentByCategory = (
  files: ICheckInFile[],
  nameById: Map<string, string>
): IRankedCategory[] => {
  const saved = savedRows(files);
  const expenses = saved.filter(
    ({ item, row }) => item.type === 'expense' && row.mode === 'create'
  );
  // Aceitar a transferência apaga, no back, a saída que o arquivo da outra conta tinha gravado.
  for (const { item, row } of saved) {
    if (item.type !== 'income' || row.mode !== 'transfer') continue;
    const deleted = expenses.findIndex((expense) => isOtherSide(expense, item));
    if (deleted >= 0) expenses.splice(deleted, 1);
  }

  const amounts = new Map<string, number>();
  for (const { item, row } of expenses) {
    let name = nameById.get(row.categoryId);
    if (!name) name = UNNAMED_CATEGORY_NAME;
    let amount = item.amount;
    const current = amounts.get(name);
    if (current !== undefined) amount += current;
    amounts.set(name, amount);
  }

  return [...amounts].map(([name, amount]) => ({ key: name, name, amount }));
};

export const checkInStage = (files: ICheckInFile[], finished: boolean): CheckInStage => {
  if (finished) return 'done';
  if (files.some((file) => file.status === 'previewing')) return 'reading';
  const hasPending = files.some(
    (file) => file.status !== 'done' && !EXCLUDED_FROM_SUMMARY.includes(file.status)
  );
  if (hasPending) return 'review';
  return 'upload';
};

export const listExceptions = (files: ICheckInFile[]): IImportException[] =>
  files.flatMap((file) => {
    if (file.status === 'done' || file.status === 'needsAccount' || !file.preview) return [];
    return file.preview.items
      .filter((item) => file.exceptionIds.includes(item.externalId))
      .map((item) => ({ file, item, row: file.rows[item.externalId]! }));
  });

export const countOpenExceptions = (files: ICheckInFile[]) =>
  listExceptions(files).filter(({ item, row }) => isOpenException(item, row)).length;

export const choiceOptions = ({ status, type }: ImportPreviewItem): ICheckInChoiceOption[] => {
  if (status === 'possible_duplicate') {
    return [
      { mode: 'link', label: 'É o mesmo' },
      { mode: 'create', label: 'É outro' },
    ];
  }
  if (status !== 'transfer') return [];

  let refusal = 'É gasto';
  if (type === 'income') refusal = 'É entrada';
  return [
    { mode: 'transfer', label: 'Transferência' },
    { mode: 'create', label: refusal },
  ];
};

const describeTransfer = ({ type, transferOf }: ImportPreviewItem, names: Map<string, string>) => {
  let other: string | undefined;
  if (transferOf) other = names.get(transferOf.accountId);
  if (!other) return 'Parece uma transferência';
  if (type === 'income') return `Parece vir de ${other}`;
  return `Parece ir para ${other}`;
};

// Depois da resposta, a dúvida some da linha.
export const describeException = (
  { item, row }: IImportException,
  nameById: Map<string, string>
) => {
  const isRefused = row.mode === 'create' && row.modeTouched;
  if (item.status === 'transfer' && !isRefused) return describeTransfer(item, nameById);
  if (item.status === 'possible_duplicate' && row.mode === 'link') {
    return 'Parece um que já está no app';
  }
  if (isOpenException(item, row)) return 'Sem categoria';
  return '';
};

const earliest = (current: string | null, candidate: string | null) => {
  if (candidate === null) return current;
  if (current === null || candidate < current) return candidate;
  return current;
};

const latest = (current: string | null, candidate: string | null) => {
  if (candidate === null) return current;
  if (current === null || candidate > current) return candidate;
  return current;
};

// Arquivos com períodos sobrepostos trazem a mesma linha, e só a primeira entra: quando o segundo
// arquivo grava, o back já a reconhece.
const findCopies = (files: ICheckInFile[]) => {
  const firstFile = new Map<string, string>();
  const keyOf = (file: ICheckInFile, item: ImportPreviewItem) =>
    `${accountIdOf(file)}:${item.externalId}`;
  for (const file of files) {
    if (!file.preview) continue;
    for (const item of file.preview.items) {
      const key = keyOf(file, item);
      if (!firstFile.has(key)) firstFile.set(key, file.id);
    }
  }
  return (file: ICheckInFile, item: ImportPreviewItem) =>
    firstFile.get(keyOf(file, item)) !== file.id;
};

// Entrada e saída só contam linhas que viram transação nova: transferência, caixinha e
// vínculo com lançamento existente não mudam a renda nem o gasto.
export const summarizeImport = (files: ICheckInFile[]): IImportSummary => {
  const summary: IImportSummary = {
    read: 0,
    fileCount: 0,
    from: null,
    through: null,
    auto: 0,
    reviewed: 0,
    ignored: 0,
    copies: 0,
    income: 0,
    expense: 0,
  };

  const isCopy = findCopies(files);
  for (const file of files) {
    const { preview } = file;
    if (!preview) continue;
    summary.fileCount += 1;
    summary.through = latest(summary.through, preview.through);
    summary.from = earliest(summary.from, preview.from);

    for (const item of preview.items) {
      summary.read += 1;
      if (preview.from === null) summary.from = earliest(summary.from, item.date);
      const copied = isCopy(file, item);
      if (copied) summary.copies += 1;
      if (copied || item.status === 'imported') {
        summary.ignored += 1;
        continue;
      }
      if (file.exceptionIds.includes(item.externalId)) summary.reviewed += 1;
      else summary.auto += 1;

      const row = file.rows[item.externalId];
      if (!row || !row.selected || row.mode !== 'create') continue;
      if (item.type === 'income') summary.income += item.amount;
      else summary.expense += item.amount;
    }
  }

  return summary;
};

// Com dois ou mais cartões, o pagamento no extrato só marca a fatura se o total dela já existir.
export const sortCardsFirst = (files: ICheckInFile[], accounts: IAccountIdWithType[]) => {
  const cards = new Set(
    accounts.filter((account) => account.type === 'credit_card').map((account) => account.id)
  );
  const isCard = (file: ICheckInFile) => cards.has(accountIdOf(file));

  return [...files.filter(isCard), ...files.filter((file) => !isCard(file))];
};

// Extrato em cartão vira dívida de fatura: só oferece conta que o arquivo aceita.
export const accountsForFile = <T extends IAccountWithType>(file: ICheckInFile, accounts: T[]) => {
  const required = file.preview?.requiredAccountType;
  if (required) return accounts.filter((account) => account.type === required);
  return accounts.filter((account) => account.type !== 'savings');
};

export const describeSalaryPeriod = ({ periodStart, periodEnd }: ImportSalaryOccurrence) => {
  const start = FN_UTILS_DATE.formatInBusinessTZ(periodStart, SALARY_DAY_PATTERN);
  const end = FN_UTILS_DATE.formatLastDay(periodEnd, SALARY_DAY_PATTERN);
  return `conta no período de ${start} a ${end}`;
};

// Entradas perto de uma ocorrência do salário, que o usuário pode marcar ou desmarcar.
export const listSalaryRows = (files: ICheckInFile[]): ISalaryRow[] => {
  const pending = summaryFiles(files);
  const isCopy = findCopies(pending);
  return pending.flatMap((file) =>
    selectedItems(file)
      .filter(
        (item) =>
          item.salaryOf && !isCopy(file, item) && file.rows[item.externalId]!.mode === 'create'
      )
      .map((item) => ({
        fileId: file.id,
        item,
        checked: file.rows[item.externalId]!.salary,
      }))
  );
};

export const buildImportPayload = (file: ICheckInFile): PostTransactionsImportBody => {
  const { accountId, accountKey, from, through, items, bill } = file.preview!;

  const payload: PostTransactionsImportBody = {
    accountId: accountId!,
    accountKey,
    through,
    items: selectedItems(file).map((item) => {
      const row = file.rows[item.externalId]!;
      const payloadItem: PostTransactionsImportBodyItemsItem = {
        externalId: item.externalId,
        type: item.type,
        amount: item.amount,
        date: item.date,
        title: item.title,
      };
      if (row.mode === 'transfer') payloadItem.transferOf = item.transferOf!.transactionId;
      else if (row.mode === 'savings') payloadItem.savingsAccountId = item.savingsAccountId!;
      else if (row.mode === 'link') payloadItem.duplicateOf = item.duplicateOf!;
      else {
        payloadItem.categoryId = row.categoryId;
        if (row.salary && item.salaryOf) {
          payloadItem.recurringTransactionId = item.salaryOf.recurringTransactionId;
        }
      }
      return payloadItem;
    }),
    // Pagamento de fatura não vira transação: marca a fatura e, na conta corrente, sai do saldo.
    billPayments: items
      .filter((item) => item.status === 'bill_payment')
      .map(({ externalId, type, amount, date }) => ({ externalId, type, amount, date })),
  };
  if (from) payload.from = from;
  if (bill) {
    payload.billDueDate = bill.dueDate;
    if (bill.total !== null) payload.billTotal = bill.total;
  }
  return payload;
};

const count = (total: number, one: string, many: string) =>
  total > 0 ? [`${total} ${total === 1 ? one : many}`] : [];

export const describePreview = (items: ImportPreviewItem[]) => {
  const total = (status: ImportPreviewItem['status']) =>
    items.filter((item) => item.status === status).length;
  const incoming = [
    ...count(total('new'), 'nova', 'novas'),
    ...count(total('possible_duplicate'), 'já lançada', 'já lançadas'),
    ...count(total('transfer'), 'transferência', 'transferências'),
    ...count(total('savings'), 'movimento de caixinha', 'movimentos de caixinha'),
    ...count(total('bill_payment'), 'pagamento de fatura', 'pagamentos de fatura'),
  ];

  let incomingLabels = ['Nada novo'];
  if (incoming.length > 0) incomingLabels = incoming;

  return [...incomingLabels, ...count(total('imported'), 'já importada', 'já importadas')].join(
    ' · '
  );
};

export const describeDiscardedRows = (count: number) => {
  if (count === 1) return '1 linha do arquivo ficou de fora por valor ou data inválidos.';
  return `${count} linhas do arquivo ficaram de fora por valor ou data inválidos.`;
};

export const describeImportResult = ({
  created,
  skipped,
  linked,
  transfers,
  billsPaid,
}: TransactionImportResult) =>
  [
    `${created} ${created === 1 ? 'transação importada' : 'transações importadas'}`,
    ...count(skipped, 'já existia', 'já existiam'),
    ...count(linked, 'confirmada', 'confirmadas'),
    ...count(transfers, 'transferência', 'transferências'),
    ...count(billsPaid, 'fatura paga', 'faturas pagas'),
  ].join(', ');

export const describeSavingsCheck = ({ name, estimated, informed, error }: ISavingsCheck) => {
  if (error) return `${name}: ${error}`;
  const money = FN_UTILS_NUMBERS.formatCurrency;
  if (estimated === null) return `${name}: saldo atualizado para ${money(informed)}`;

  const difference = informed - estimated;
  if (difference === 0) return `${name}: igual à estimativa`;
  const direction = difference > 0 ? 'acima' : 'abaixo';
  return `${name}: ${money(Math.abs(difference))} ${direction} da estimativa`;
};

// openBill só vem preenchido em cartão.
export const openBillCards = (accounts: Account[]) => {
  const cards: IOpenBillCard[] = [];
  for (const { id, name, openBill } of accounts) {
    if (!openBill) continue;
    const { dueDate, amount, informedAt } = openBill;
    cards.push({ accountId: id, name, dueDate, amount, informedAt });
  }
  return cards;
};

export const describeOpenBillCheck = ({ name, amount, dueDate, error }: IOpenBillCheck) => {
  if (error) return `${name}: ${error}`;
  const due = shortDay(dueDate);
  const money = FN_UTILS_NUMBERS.formatCurrency(amount);
  return `${name}: fatura aberta que vence ${due} atualizada para ${money}`;
};

// Resultado novo substitui só o da mesma conta: o de outra conta continua no resumo.
export const mergeChecks = <T extends ICheckInCheck>(current: T[], incoming: T[]) => {
  const replaced = new Set(incoming.map(({ accountId }) => accountId));
  return [...current.filter(({ accountId }) => !replaced.has(accountId)), ...incoming];
};

// Valor de quem gravou sai do campo; quem falhou continua digitado para nova tentativa.
export const keepFailedValues = (values: Record<string, string>, checks: ICheckInCheck[]) => {
  const kept: Record<string, string> = { ...values };
  for (const { accountId, error } of checks) {
    if (error === null) delete kept[accountId];
  }
  return kept;
};
