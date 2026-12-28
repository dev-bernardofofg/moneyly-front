import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type {
  ICheckInFile,
  ICheckInTimelineRow,
  ImportPreviewItem,
} from '@/types/routes-check-in.type';
import { checkInReducer, createCheckInFile } from './check-in.helpers';

export const importItem = (changes: Partial<ImportPreviewItem> = {}): ImportPreviewItem => ({
  externalId: 'item:1',
  type: 'expense',
  amount: 2500,
  date: '2026-12-04T15:00:00.000Z',
  title: 'Padaria Exemplo',
  status: 'new',
  duplicateOf: null,
  transferOf: null,
  savingsAccountId: null,
  suggestedCategoryId: 'market',
  suggestionSource: 'rule',
  salaryOf: null,
  salarySuggested: false,
  ...changes,
});

export const importPreview = (
  items: ImportPreviewItem[],
  changes: Partial<TransactionImportPreview> = {}
): TransactionImportPreview => ({
  accountId: 'bank-a',
  needsAccount: false,
  accountKey: '000:1',
  requiredAccountType: null,
  from: '2026-12-01T15:00:00.000Z',
  through: '2026-12-06T15:00:00.000Z',
  bill: null,
  discardedRows: 0,
  items,
  ...changes,
});

// Passa pelo reducer: linhas, exceções e estado saem como na tela.
export const readFile = (
  name: string,
  preview: TransactionImportPreview,
  changes: Partial<ICheckInFile> = {}
): ICheckInFile => {
  const [file] = checkInReducer([createCheckInFile(name, new File([], name))], {
    type: 'previewed',
    id: name,
    preview,
    content: '',
    coveredBefore: '2026-11-30',
  });
  return { ...file!, ...changes };
};

export const timelineRow = (changes: Partial<ICheckInTimelineRow> = {}): ICheckInTimelineRow => ({
  accountId: 'bank-a',
  name: 'Banco A',
  lastImport: 'último extrato até 30/11',
  files: [],
  gap: null,
  covered: { left: 0, width: 80 },
  filled: [],
  missing: [],
  columns: [],
  ...changes,
});
