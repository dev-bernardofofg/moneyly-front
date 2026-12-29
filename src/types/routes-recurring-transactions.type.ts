import type {
  PostRecurringTransactionsFromSuggestionsMutationRequest,
  RecurringSuggestion,
  RecurringTransactionFrequencyEnumKey,
  RecurringTransactionListItem,
  RecurringTransactionTypeEnumKey,
} from '@/api/generated';
import type { IBaseTableOptions } from '@/types/components-tables.type';

export interface IRecurringTransactionTableProps extends IBaseTableOptions {
  recurringTransactions: RecurringTransactionListItem[];
  names: ICommitmentNames;
  isLoading: boolean;
  selectedDay?: string | null;
  onHighlight?: (id: string | null) => void;
  onRemoved?: () => void;
}

export interface IRecurringAmountFieldProps {
  title: string;
  amount: number;
  type: RecurringTransactionTypeEnumKey;
  disabled?: boolean;
  isSaving?: boolean;
  onSave: (cents: number) => void;
}

export interface IRecurringCategoryIconProps {
  categoryName: string;
}

export interface IRecurringRowProps {
  item: RecurringTransactionListItem;
}

export type IRecurringRowDialog = 'edit' | 'remove' | null;

export interface IRecurringRowMenuProps extends IRecurringRowProps {
  onRemoved?: () => void;
}

// Recorrente ou sugestão, com os dias já em yyyy-MM-dd de São Paulo.
export interface ICommitment {
  id: string;
  type: RecurringTransactionTypeEnumKey;
  title: string;
  amount: number;
  categoryName: string;
  accountName: string;
  frequency: RecurringTransactionFrequencyEnumKey;
  dayOfMonth: number | null;
  dayOfWeek: number | null;
  startDay: string;
  nextDay: string;
  // Ocorrência paga e dia do lançamento: podem diferir em até 7 dias.
  paidDay: string | null;
  paidOn: string | null;
  // Parcelas a partir de nextDay.
  remaining: number | null;
  isActive: boolean;
}

export interface ICommitmentNames {
  categoryNames: Map<string, string>;
  accountNames: Map<string, string>;
  defaultAccountId?: string;
}

export interface ICommitmentTotals {
  income: number;
  expense: number;
  left: number;
  pct: number | null;
}

export interface ICommitmentEntry {
  commitment: ICommitment;
  isPaid: boolean;
}

export interface ICommitmentCell {
  day: string;
  inRange: boolean;
  isPast: boolean;
  isToday: boolean;
  entries: ICommitmentEntry[];
  income: number;
  expense: number;
}

export interface ICommitmentCalendarInput {
  items: ICommitment[];
  from: string;
  through: string;
  today: string;
}

export interface IRecurringGaugeProps {
  totals: ICommitmentTotals;
  isPartial?: boolean;
}

export interface IRecurringCalendarProps {
  weeks: ICommitmentCell[][];
  from: string;
  through: string;
  selectedDay: string | null;
  highlightedId: string | null;
  onSelectDay: (day: string | null) => void;
  nextIncomeDay: string | null;
}

export interface IRecurringCalendarCellProps {
  cell: ICommitmentCell;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelectDay: (day: string | null) => void;
}

export interface IRecurringRow extends ICommitment {
  source: RecurringTransactionListItem;
}

export interface ISuggestionItem extends ICommitment {
  source: RecurringSuggestion;
}

// Só o que a pessoa mudou: uma nova leitura não apaga a escolha.
export interface ISuggestionChange {
  isSelected?: boolean;
  amount?: number;
}

export type ISuggestionPayload = Omit<
  PostRecurringTransactionsFromSuggestionsMutationRequest['items'][number],
  'idempotencyKey'
>;

export type ISuggestionPayloadInput = Pick<ISuggestionItem, 'source' | 'amount'>;

export interface IRefusedField {
  field: string;
  message: string;
}

export interface IRecurringSuggestionsProps {
  suggestions: ISuggestionItem[];
  chosen: ICommitment[];
  isSelected: (id: string) => boolean;
  toggle: (id: string) => void;
  setAmount: (id: string, cents: number) => void;
  register: () => void;
  isRegistering: boolean;
  // Dentro do diálogo, que já é o cartão.
  isEmbedded?: boolean;
}

export interface IRecurringSuggestionsAction extends IRecurringSuggestionsProps {
  isLoading: boolean;
  hasError: boolean;
  retry: () => void;
}

export interface IRecurringSuggestionRowProps {
  item: ISuggestionItem;
  isSelected: boolean;
  disabled: boolean;
  onToggle: (id: string) => void;
  onAmountChange: (id: string, cents: number) => void;
}

export interface IRecurringSuggestionsOptions {
  onRegistered?: () => void;
}

export interface IRecurringPeriod {
  from: string;
  through: string;
}

export interface IRecurringCurrentPeriod {
  period: IRecurringPeriod | null;
  hasError: boolean;
  retry: () => void;
}

export type IRecurringStage = 'loading' | 'start' | 'table';

export interface IRecurringOverviewProps {
  commitments: ICommitment[];
  currentPeriod: IRecurringCurrentPeriod;
  isLoading: boolean;
  isPartial: boolean;
  selectedDay: string | null;
  highlightedId: string | null;
  onSelectDay: (day: string | null) => void;
}

export interface IRecurringStartProps {
  suggestions: IRecurringSuggestionsAction;
}

export interface IRecurringFocus {
  setHeading: (node: HTMLHeadingElement | null) => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  isDialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  closeAfterRegister: () => void;
  handleCloseFocus: (event: Event) => void;
  setStartRegion: (node: HTMLDivElement | null) => void;
  focusAfterRemoval: () => void;
  closeEmptiedDialog: () => void;
}

export interface IRecurringRegisteredProps extends IRecurringTransactionTableProps {
  suggestions: IRecurringSuggestionsAction;
  focus: IRecurringFocus;
}
