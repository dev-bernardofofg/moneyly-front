import type { ReactNode } from 'react';
import type { Account } from '@/api/generated/types/Account';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type { TransactionImportResult } from '@/api/generated/types/TransactionImportResult';

export type ImportPreviewItem = TransactionImportPreview['items'][number];

export interface ImportRowState {
  selected: boolean;
  categoryId: string;
  // create = nova transação; transfer = junta com a outra ponta; link = confirma o lançamento
  // que já está no app. Os dois últimos não levam categoria.
  mode: 'create' | 'transfer' | 'link' | 'savings';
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

export interface CheckInReviewProps {
  file: CheckInFile;
  disabled: boolean;
  onChooseCategory: (title: string, categoryId: string) => void;
  onChooseMode: (externalId: string, mode: ImportRowState['mode']) => void;
}

export interface BillSummaryProps {
  file: CheckInFile;
}

export interface CheckInFileCardProps extends Omit<CheckInReviewProps, 'disabled'> {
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
  onRestart: () => void;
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
