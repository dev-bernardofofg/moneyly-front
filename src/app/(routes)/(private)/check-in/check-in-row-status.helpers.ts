import type { TransactionImportResult } from '@/api/generated/types/TransactionImportResult';
import type {
  IBillMismatch,
  ICheckInFile,
  ICheckInFileMenuEntry,
  ICheckInFileActionsProps,
  ICheckInTimelineRow,
  IRowNotice,
  IRowStatus,
  RowTone,
} from '@/types/routes-check-in.type';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import {
  ACCOUNT_CHANGEABLE,
  MISSING_CATEGORY_MESSAGE,
  ROW_REMOVABLE,
  SAVED_LABEL,
} from './check-in.constant';
import {
  accountIdOf,
  billRowsTotal,
  describeDiscardedRows,
  describeImportResult,
  hasMissingCategory,
  shortDay,
  summarizeImport,
} from './check-in.helpers';

const money = FN_UTILS_NUMBERS.formatCurrency;

const statusOf = (tone: RowTone, title: string, detail = ''): IRowStatus => ({
  tone,
  title,
  detail,
  income: 0,
  expense: 0,
  notices: [],
});

const describePeriod = (from: string | null, through: string) => {
  if (!from) return `até ${shortDay(through)}`;
  return `${shortDay(from)} a ${shortDay(through)}`;
};

const describeExisting = (total: number) => {
  if (total === 0) return '';
  if (total === 1) return '1 já estava aqui';
  return `${total} já estavam aqui`;
};

const sumResults = (files: ICheckInFile[]) => {
  const total: TransactionImportResult = {
    created: 0,
    skipped: 0,
    linked: 0,
    transfers: 0,
    billsPaid: 0,
  };
  for (const { result } of files) {
    if (!result) continue;
    total.created += result.created;
    total.skipped += result.skipped;
    total.linked += result.linked;
    total.transfers += result.transfers;
    total.billsPaid += result.billsPaid;
  }
  return total;
};

const billMismatch = (file: ICheckInFile): IBillMismatch[] => {
  const { bill, items } = file.preview!;
  if (!bill || bill.total === null) return [];

  const read = billRowsTotal(items);
  if (read === bill.total) return [];

  let title = `Faltam ${money(bill.total - read)}`;
  if (read > bill.total) title = `Sobram ${money(read - bill.total)}`;
  return [{ file, title, detail: `lido ${money(read)} · fatura ${money(bill.total)}` }];
};

// Vale também na bandeja: a fatura já diz qual é antes de ter conta.
export const describeFileHints = ({ preview }: ICheckInFile) => {
  if (!preview) return [];
  const { bill, discardedRows } = preview;
  const hints: string[] = [];
  if (bill) {
    let text = `venc. ${shortDay(bill.dueDate)}`;
    if (bill.total !== null) text = `${text} · total ${money(bill.total)}`;
    hints.push(text);
  }
  if (discardedRows > 0) hints.push(describeDiscardedRows(discardedRows));
  return hints;
};

const fileNotices = (file: ICheckInFile): IRowNotice[] => {
  if (file.status === 'done') return [{ fileId: file.id, text: SAVED_LABEL, tone: 'muted' }];

  const notices: IRowNotice[] = [];
  const add = (tone: RowTone, text: string) => notices.push({ fileId: file.id, text, tone });

  for (const hint of describeFileHints(file)) add('muted', hint);
  if (hasMissingCategory(file)) add('error', MISSING_CATEGORY_MESSAGE);
  if (file.error) add('error', file.error);
  return notices;
};

const describeRead = (files: ICheckInFile[]): IRowStatus => {
  const { read, ignored, copies, income, expense, from, through } = summarizeImport(files);
  if (read === 0) return statusOf('plain', 'Sem movimento', describePeriod(from, through!));

  const existing = describeExisting(ignored - copies);
  const added = read - ignored;
  if (added === 0) return statusOf('plain', 'Nada novo', existing);

  let title = `${added} lançamentos`;
  if (added === 1) title = '1 lançamento';
  return { ...statusOf('plain', title, existing), income, expense };
};

const describePending = (row: ICheckInTimelineRow, pending: ICheckInFile[]): IRowStatus => {
  const nameOf = (text: string, file: ICheckInFile) => {
    if (row.files.length === 1) return text;
    return `${file.source.name}: ${text}`;
  };
  const failed = pending.some(({ status }) => status === 'confirmFailed');
  const saving = pending.some(({ status }) => status === 'confirming');
  const mismatches = pending.flatMap(billMismatch);

  let status = describeRead(pending);
  if (saving) status = statusOf('muted', 'salvando...');
  if (failed) status = statusOf('error', 'Não foi salvo');
  if (!saving && !failed && mismatches.length > 0) {
    const { file, title, detail } = mismatches.shift()!;
    status = statusOf('warning', title, nameOf(detail, file));
  }

  const notices = row.files.flatMap((file) =>
    fileNotices(file).map((notice) => ({ ...notice, text: nameOf(notice.text, file) }))
  );
  for (const { file, title, detail } of mismatches) {
    notices.push({ fileId: file.id, text: nameOf(`${title}, ${detail}`, file), tone: 'warning' });
  }
  return { ...status, notices };
};

export const describeRow = (row: ICheckInTimelineRow): IRowStatus => {
  if (row.files.length === 0) {
    if (row.gap) return statusOf('warning', row.gap.label);
    return statusOf('muted', 'em dia');
  }

  const pending = row.files.filter((file) => file.status !== 'done');
  if (pending.length === 0) {
    return statusOf('success', SAVED_LABEL, describeImportResult(sumResults(row.files)));
  }
  return describePending(row, pending);
};

export const fileMenuEntries = (
  files: ICheckInFile[],
  accountOptionsFor: ICheckInFileActionsProps['accountOptionsFor']
): ICheckInFileMenuEntry[] =>
  files
    .map((file) => {
      let moves = accountOptionsFor(file).filter(({ value }) => value !== accountIdOf(file));
      if (!ACCOUNT_CHANGEABLE.includes(file.status)) moves = [];
      return { file, moves, canRemove: ROW_REMOVABLE.includes(file.status) };
    })
    .filter(({ moves, canRemove }) => canRemove || moves.length > 0);
