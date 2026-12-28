import type { ReactNode, Ref } from 'react';
import type { Account } from '@/api/generated/types/Account';
import type { TransactionCategory } from '@/api/generated/types/TransactionCategory';
import type { TransactionImportPreview } from '@/api/generated/types/TransactionImportPreview';
import type { TransactionImportResult } from '@/api/generated/types/TransactionImportResult';

export type ImportPreviewItem = TransactionImportPreview['items'][number];

export type ImportSalaryOccurrence = NonNullable<ImportPreviewItem['salaryOf']>;

export interface IImportRowState {
  selected: boolean;
  categoryId: string;
  // create = nova transação; transfer = junta com a outra ponta; link = confirma o lançamento
  // que já está no app. Os dois últimos não levam categoria.
  mode: 'create' | 'transfer' | 'link' | 'savings';
  // Entrada que conta como salário: vai para o período que ele paga, não o da própria data.
  salary: boolean;
  // O usuário mexeu na caixa: a deduplicação entre arquivos não a altera mais.
  salaryTouched: boolean;
  // O usuário respondeu, mesmo que tenha ficado com a sugestão: a exceção deixa de estar aberta.
  modeTouched: boolean;
  categoryTouched: boolean;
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

export interface ICheckInFile {
  id: string;
  source: File;
  // Base64url guardado na primeira leitura: a prévia é refeita sem reenvio do arquivo.
  content: string | null;
  status: CheckInStatus;
  preview: TransactionImportPreview | null;
  rows: Record<string, IImportRowState>;
  // Fixado na prévia: escolher a categoria não pode tirar a linha da revisão.
  exceptionIds: string[];
  error: string | null;
  result: TransactionImportResult | null;
  // Dia (yyyy-MM-dd, não instante) até onde a conta ia quando o arquivo foi lido.
  coveredBefore: string | null;
}

export interface ICheckInAddedAction {
  type: 'added';
  files: ICheckInFile[];
}

export interface ICheckInPreviewingAction {
  type: 'previewing';
  id: string;
}

export interface ICheckInPreviewedAction {
  type: 'previewed';
  id: string;
  preview: TransactionImportPreview;
  content: string;
  coveredBefore: string | null;
}

export interface ICheckInRefreshedAction {
  type: 'refreshed';
  id: string;
  preview: TransactionImportPreview;
}

export interface ICheckInPreviewFailedAction {
  type: 'previewFailed';
  id: string;
  error: string;
}

export interface ICheckInCategoryChosenAction {
  type: 'categoryChosen';
  id: string;
  title: string;
  categoryId: string;
}

export interface ICheckInSalaryChosenAction {
  type: 'salaryChosen';
  id: string;
  externalId: string;
  salary: boolean;
}

export interface ICheckInModeChosenAction {
  type: 'modeChosen';
  id: string;
  externalId: string;
  mode: IImportRowState['mode'];
}

export interface ICheckInConfirmingAction {
  type: 'confirming';
  id: string;
}

export interface ICheckInConfirmedAction {
  type: 'confirmed';
  id: string;
  result: TransactionImportResult;
}

export interface ICheckInConfirmFailedAction {
  type: 'confirmFailed';
  id: string;
  error: string;
}

export interface ICheckInRemovedAction {
  type: 'removed';
  id: string;
}

export interface ICheckInResetAction {
  type: 'reset';
}

export type CheckInAction =
  | ICheckInAddedAction
  | ICheckInPreviewingAction
  | ICheckInPreviewedAction
  | ICheckInRefreshedAction
  | ICheckInPreviewFailedAction
  | ICheckInCategoryChosenAction
  | ICheckInModeChosenAction
  | ICheckInSalaryChosenAction
  | ICheckInConfirmingAction
  | ICheckInConfirmedAction
  | ICheckInConfirmFailedAction
  | ICheckInRemovedAction
  | ICheckInResetAction;

export interface IAccountWithType {
  type: string;
}

export interface IAccountIdWithType extends IAccountWithType {
  id: string;
}

export interface IFreeBalanceReading {
  total: number;
  // Parte do medidor preenchida, de 0 a 1.
  fill: number;
}

export interface IFreeBalanceChange {
  before: number | null;
  after: IFreeBalanceReading | null;
}

export interface ICheckInAccountOption {
  label: string;
  value: string;
}

export interface IImportCategoryPickerProps {
  label: string;
  value: string;
  // Sem resposta: a sugestão não aparece como se fosse a escolha.
  isOpen: boolean;
  disabled?: boolean;
  onChange: (categoryId: string) => void;
}

export interface ICheckInResultProps {
  balance: IFreeBalanceChange;
  files: ICheckInFile[];
  savingsChecks: ISavingsCheck[];
  openBillChecks: IOpenBillCheck[];
  // null = as categorias não carregaram.
  categoryNames: Map<string, string> | null;
  onRestart: () => void;
}

export interface ICheckInProgress {
  files: ICheckInFile[];
  importing: boolean;
  finished: boolean;
  balance: IFreeBalanceChange | null;
}

// Gravação feita depois da importação, listada no resumo final.
export interface ICheckInCheck {
  accountId: string;
  error: string | null;
}

// Saldo da caixinha conferido no check-in. estimated é null sem saldo inicial anterior.
export interface ISavingsCheck extends ICheckInCheck {
  name: string;
  estimated: number | null;
  informed: number;
}

export interface ICheckInSavingsProps {
  accounts: Account[];
  values: Record<string, string>;
  onChange: (accountId: string, value: string) => void;
}

// Cartão no check-in, com a fatura que recebe uma compra feita hoje.
export interface IOpenBillCard {
  accountId: string;
  name: string;
  dueDate: string;
  amount: number | null;
  informedAt: string | null;
}

export interface IOpenBillCheck extends ICheckInCheck {
  name: string;
  amount: number;
  dueDate: string;
}

export interface ICheckInOpenBillsProps {
  cards: IOpenBillCard[];
  values: Record<string, string>;
  onChange: (accountId: string, value: string) => void;
}

export interface ICheckInBankFieldsProps {
  openBills: ICheckInOpenBillsProps;
  savings: ICheckInSavingsProps;
  disabled: boolean;
}

export interface ICheckInMoneyInputProps {
  id: string;
  describedBy: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

export interface ICheckInResultListProps<T extends ICheckInCheck> {
  label: string;
  checks: T[];
  describeCheck: (check: T) => string;
}

export interface ICheckInPreviewResponse {
  data: TransactionImportPreview;
}

export interface ICheckInPreviewMutateData {
  file: string;
  accountId?: string;
}

export interface ICheckInPreviewMutateArgs {
  data: ICheckInPreviewMutateData;
}

export interface ICheckInAccountsMockState {
  isLoading: boolean;
  isError: boolean;
}

export interface ICreateCategoryMockData {
  name: string;
}

export interface ICreateCategoryMockArgs {
  data: ICreateCategoryMockData;
}

export interface ICheckInCategoriesMock {
  data: Pick<TransactionCategory, 'id' | 'name'>[];
}

export interface ICreateCategoryMockResponse {
  data: Pick<TransactionCategory, 'id' | 'name'>;
}

export interface ICreateCategoryMockMutation {
  onSuccess: (response: ICreateCategoryMockResponse) => void;
}

export interface ICreateCategoryMockOptions {
  mutation: ICreateCategoryMockMutation;
}

export interface ICheckInHeaderMockProps {
  title: string;
}

export interface ICheckInWrapperProps {
  children: ReactNode;
}

export interface ICheckInLockProps {
  disabled: boolean;
}

export interface ICheckInExternalIdRow {
  externalId: string;
}

export type CheckInStage = 'upload' | 'reading' | 'review' | 'done';

export interface IImportSummary {
  read: number;
  fileCount: number;
  from: string | null;
  through: string | null;
  auto: number;
  reviewed: number;
  ignored: number;
  // Parte de ignored: a linha que também veio em outro arquivo da mesma conta.
  copies: number;
  income: number;
  expense: number;
}

export interface IImportRow {
  file: ICheckInFile;
  item: ImportPreviewItem;
  row: IImportRowState;
}

export type IImportException = IImportRow;

export interface IExceptionsCardProps {
  files: ICheckInFile[];
  nameById: Map<string, string>;
  disabled: boolean;
  bankFields: Omit<ICheckInBankFieldsProps, 'disabled'>;
  onChooseCategory: (fileId: string, title: string, categoryId: string) => void;
  onChooseMode: (fileId: string, externalId: string, mode: IImportRowState['mode']) => void;
  onChooseSalary: (fileId: string, externalId: string, salary: boolean) => void;
}

export interface ICheckInExceptionRowProps extends Omit<
  IExceptionsCardProps,
  'files' | 'bankFields'
> {
  exception: IImportException;
}

export interface ICheckInChoiceOption {
  mode: IImportRowState['mode'];
  label: string;
}

export interface ICheckInChoiceProps {
  title: string;
  options: ICheckInChoiceOption[];
  // null = sem resposta, nenhuma opção marcada.
  value: IImportRowState['mode'] | null;
  disabled: boolean;
  onChange: (mode: IImportRowState['mode']) => void;
}

export interface ISalaryRow {
  fileId: string;
  item: ImportPreviewItem;
  checked: boolean;
}

export interface ICheckInSalaryProps {
  rows: ISalaryRow[];
  onChange: (fileId: string, externalId: string, salary: boolean) => void;
}

export interface ICheckInConfirmNote {
  files: ICheckInFile[];
  openCount: number;
  importing: boolean;
}

export interface ICheckInConfirmCardProps {
  files: ICheckInFile[];
  openCount: number;
  importing: boolean;
  canConfirm: boolean;
  salary: ICheckInSalaryProps;
  onConfirm: () => void;
}

// Dias em yyyy-MM-dd, os dois inclusivos.
export interface ITimelineSpan {
  from: string;
  through: string;
}

// Posição e largura em % da janela.
export interface ITimelineBox {
  left: number;
  width: number;
}

export interface ITimelineTick {
  day: string;
  label: string;
  left: number;
}

export interface ITimelineColumn extends ITimelineBox {
  day: string;
  amount: number;
  height: number;
}

export type TimelineGapKind = 'days' | 'bill' | 'never' | 'late';

export interface ITimelineGap {
  kind: TimelineGapKind;
  span: ITimelineSpan | null;
  label: string;
}

export interface ICheckInTimelineRow {
  accountId: string;
  name: string;
  lastImport: string;
  files: ICheckInFile[];
  // null = em dia. Não considera os arquivos do lote.
  gap: ITimelineGap | null;
  covered: ITimelineBox | null;
  filled: ITimelineBox[];
  missing: ITimelineBox[];
  columns: ITimelineColumn[];
}

export interface ITimelineInput {
  accounts: Account[];
  files: ICheckInFile[];
  today: string;
}

export interface ICheckInDropOverlayProps {
  count: number | null;
  busy: boolean;
  importing: boolean;
}

export interface ICheckInUploadStripProps {
  onPick: () => void;
}

export interface ICheckInTrayItem {
  file: ICheckInFile;
  state: 'reading' | 'queued' | 'needsAccount' | 'failed';
}

export interface IFocusHandOff {
  choose: (action: () => void) => void;
  handleCloseFocus: (event: Event) => void;
}

export interface ICheckInFileActionsProps {
  files: ICheckInFile[];
  busy: boolean;
  accountOptionsFor: (file: ICheckInFile) => ICheckInAccountOption[];
  onChooseAccount: (file: ICheckInFile, accountId: string) => void;
  onRemove: (fileId: string) => void;
  // O controle usado saiu da tela ou deixou de valer: a tela decide para onde vai o foco.
  onFocusLost: () => void;
}

export type RowTone = 'muted' | 'plain' | 'warning' | 'success' | 'error';

export interface IRowNotice {
  fileId: string;
  text: string;
  tone: RowTone;
}

export interface IRowStatus {
  tone: RowTone;
  title: string;
  detail: string;
  income: number;
  expense: number;
  notices: IRowNotice[];
}

export interface IBillMismatch {
  file: ICheckInFile;
  title: string;
  detail: string;
}

export interface ICheckInFileMenuEntry {
  file: ICheckInFile;
  moves: ICheckInAccountOption[];
  canRemove: boolean;
}

export interface ICheckInTimelineBarProps {
  row: ICheckInTimelineRow;
}

export interface ICheckInTimelineRowProps extends Omit<ICheckInFileActionsProps, 'files'> {
  row: ICheckInTimelineRow;
}

export interface ICheckInTimelineProps extends Omit<ICheckInFileActionsProps, 'files'> {
  rows: ICheckInTimelineRow[];
  ticks: ITimelineTick[];
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
  action?: ReactNode;
  children?: ReactNode;
}
