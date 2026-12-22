import type { ReactNode } from 'react';
import type { Account } from '@/api/generated/types/Account';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type { TransactionImportResult } from '@/api/generated/types/TransactionImportResult';

export type ImportPreviewItem = TransactionImportPreview['items'][number];

export type ImportSalaryOccurrence = NonNullable<ImportPreviewItem['salaryOf']>;

export interface ImportRowState {
  selected: boolean;
  categoryId: string;
  // create = nova transação; transfer = junta com a outra ponta; link = confirma o lançamento
  // que já está no app. Os dois últimos não levam categoria.
  mode: 'create' | 'transfer' | 'link' | 'savings';
  // Entrada que conta como salário: vai para o período que ele paga, não o da própria data.
  salary: boolean;
  // O usuário mexeu na caixa: a deduplicação entre arquivos não a altera mais.
  salaryTouched: boolean;
}

export type CheckInStatus =
  | 'previewing'
  | 'needsAccount'
  | 'ready'
  | 'review'
  | 'failed'
  | 'confirming'
  | 'done'
  | 'confirmFailed';

export interface CheckInFile {
  id: string;
  source: File;
  // Base64url guardado na primeira leitura: a prévia é refeita sem reenvio do arquivo.
  content: string | null;
  status: CheckInStatus;
  preview: TransactionImportPreview | null;
  rows: Record<string, ImportRowState>;
  // Fixado na prévia: escolher a categoria não pode tirar a linha da revisão.
  exceptionIds: string[];
  error: string | null;
  result: TransactionImportResult | null;
}

export interface CheckInAddedAction {
  type: 'added';
  files: CheckInFile[];
}

export interface CheckInPreviewingAction {
  type: 'previewing';
  id: string;
}

export interface CheckInPreviewedAction {
  type: 'previewed';
  id: string;
  preview: TransactionImportPreview;
  content: string;
}

export interface CheckInRefreshedAction {
  type: 'refreshed';
  id: string;
  preview: TransactionImportPreview;
}

export interface CheckInPreviewFailedAction {
  type: 'previewFailed';
  id: string;
  error: string;
}

export interface CheckInCategoryChosenAction {
  type: 'categoryChosen';
  id: string;
  title: string;
  categoryId: string;
}

export interface CheckInSalaryChosenAction {
  type: 'salaryChosen';
  id: string;
  externalId: string;
  salary: boolean;
}

export interface CheckInModeChosenAction {
  type: 'modeChosen';
  id: string;
  externalId: string;
  mode: ImportRowState['mode'];
}

export interface CheckInConfirmingAction {
  type: 'confirming';
  id: string;
}

export interface CheckInConfirmedAction {
  type: 'confirmed';
  id: string;
  result: TransactionImportResult;
}

export interface CheckInConfirmFailedAction {
  type: 'confirmFailed';
  id: string;
  error: string;
}

export interface CheckInRemovedAction {
  type: 'removed';
  id: string;
}

export interface CheckInResetAction {
  type: 'reset';
}

export type CheckInAction =
  | CheckInAddedAction
  | CheckInPreviewingAction
  | CheckInPreviewedAction
  | CheckInRefreshedAction
  | CheckInPreviewFailedAction
  | CheckInCategoryChosenAction
  | CheckInModeChosenAction
  | CheckInSalaryChosenAction
  | CheckInConfirmingAction
  | CheckInConfirmedAction
  | CheckInConfirmFailedAction
  | CheckInRemovedAction
  | CheckInResetAction;

export interface AccountWithType {
  type: string;
}

export interface AccountIdWithType extends AccountWithType {
  id: string;
}

export interface FreeBalanceChange {
  before: number | null;
  after: number | null;
}

export interface CheckInAccountOption {
  label: string;
  value: string;
}

export interface BillSummaryProps {
  file: CheckInFile;
}

export interface CheckInFileCardProps {
  file: CheckInFile;
  busy: boolean;
  accountOptions: CheckInAccountOption[];
  accountName?: string;
  onChooseAccount: (accountId: string) => void;
  onRetry: () => void;
  onRemove: () => void;
}

export interface ImportCategoryPickerProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (categoryId: string) => void;
}

export interface FinalSummaryProps {
  balance: FreeBalanceChange;
  files: CheckInFile[];
  savingsChecks: SavingsCheck[];
  openBillChecks: OpenBillCheck[];
  onRestart: () => void;
}

// Gravação feita depois da importação, listada no resumo final.
export interface CheckInCheck {
  accountId: string;
  error: string | null;
}

// Saldo da caixinha conferido no check-in. estimated é null sem saldo inicial anterior.
export interface SavingsCheck extends CheckInCheck {
  name: string;
  estimated: number | null;
  informed: number;
}

export interface CheckInSavingsProps {
  accounts: Account[];
  values: Record<string, string>;
  disabled: boolean;
  onChange: (accountId: string, value: string) => void;
}

// Cartão no check-in, com a fatura que recebe uma compra feita hoje.
export interface OpenBillCard {
  accountId: string;
  name: string;
  dueDate: string;
  amount: number | null;
  informedAt: string | null;
}

export interface OpenBillCheck extends CheckInCheck {
  name: string;
  amount: number;
  dueDate: string;
}

export interface CheckInOpenBillsProps {
  cards: OpenBillCard[];
  values: Record<string, string>;
  disabled: boolean;
  onChange: (accountId: string, value: string) => void;
}

export interface CheckInMoneyInputProps {
  id: string;
  labelledBy: string;
  describedBy: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

export interface CheckInResultListProps<T extends CheckInCheck> {
  label: string;
  checks: T[];
  describeCheck: (check: T) => string;
}

export interface FileDropZoneProps {
  busy: boolean;
  onFiles: (files: File[]) => void;
}

export interface AccountsFreshnessProps {
  accounts: Account[];
}

export interface CheckInPreviewResponse {
  data: TransactionImportPreview;
}

export interface CheckInPreviewMutateData {
  file: string;
  accountId?: string;
}

export interface CheckInPreviewMutateArgs {
  data: CheckInPreviewMutateData;
}

export interface CheckInHeaderMockProps {
  title: string;
}

export interface CheckInWrapperProps {
  children: ReactNode;
}

export interface CheckInExternalIdRow {
  externalId: string;
}

export type CheckInStage = 'upload' | 'review' | 'summary' | 'done';

export interface CheckInStageInput {
  finished: boolean;
  importing: boolean;
  summaryOpen: boolean;
}

export interface CheckInStepperProps {
  stage: CheckInStage;
}

export interface ImportAccountSummary {
  accountId: string;
  count: number;
  income: number;
  expense: number;
}

export interface ImportSummary {
  read: number;
  fileCount: number;
  from: string | null;
  through: string | null;
  auto: number;
  reviewed: number;
  ignored: number;
  income: number;
  expense: number;
  byAccount: ImportAccountSummary[];
}

export interface ImportException {
  file: CheckInFile;
  item: ImportPreviewItem;
  row: ImportRowState;
}

export interface ExceptionsCardProps {
  files: CheckInFile[];
  nameById: Map<string, string>;
  disabled: boolean;
  onChooseCategory: (fileId: string, title: string, categoryId: string) => void;
  onChooseMode: (fileId: string, externalId: string, mode: ImportRowState['mode']) => void;
  onChooseSalary: (fileId: string, externalId: string, salary: boolean) => void;
}

export interface SentFilesCardProps {
  files: CheckInFile[];
  busy: boolean;
  nameById: Map<string, string>;
  accountOptionsFor: (file: CheckInFile) => CheckInAccountOption[];
  onChooseAccount: (file: CheckInFile, accountId: string) => void;
  onRetry: (file: CheckInFile) => void;
  onRemove: (fileId: string) => void;
}

export interface SalaryRow {
  fileId: string;
  item: ImportPreviewItem;
  checked: boolean;
}

export interface CheckInSalaryProps {
  rows: SalaryRow[];
  disabled: boolean;
  onChange: (fileId: string, externalId: string, salary: boolean) => void;
}

export interface CheckInSummaryProps {
  files: CheckInFile[];
  nameById: Map<string, string>;
  before: number | null;
  importing: boolean;
  salary: Omit<CheckInSalaryProps, 'disabled'>;
  savings: Omit<CheckInSavingsProps, 'disabled'>;
  openBills: Omit<CheckInOpenBillsProps, 'disabled'>;
  onConfirm: () => void;
  onBack: () => void;
}

export interface ContinueCardProps {
  read: number;
  canContinue: boolean;
  onContinue: () => void;
}
