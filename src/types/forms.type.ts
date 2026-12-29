import type { Account } from '@/api/generated/types/Account';
import type {
  Category,
  GetCategoriesHidden200,
  TransactionCategory,
} from '@/api/generated/hooks/moneylyAPI.schemas';
import type {
  Company,
  OvertimeRecord,
  RecurringTransaction,
  TransactionListItem,
} from '@/api/generated';

export interface IConfirmActionFormProps {
  onConfirm: () => void;
  title: string;
  description: string;
  trigger: React.ReactNode;
  isLoading?: boolean;

  variant?: 'default' | 'active';
  icon?: React.ReactNode;
}

export interface IClosePeriodFormProps {
  startDate: string;
}

export interface IAdjustPeriodFormProps {
  startDate: string;
  expectedEnd: string;
}

export interface IInitialConfigFormProps {
  onSuccess: () => void;
}

export interface IUpsertAccountFormProps {
  account?: Account;
}

export interface IUpsertCategoryFormProps {
  category?: TransactionCategory;
}

export interface IUpsertCompanyFormProps {
  company?: Company;
}

export interface IUpsertOvertimeFormProps {
  overtimeRecord?: OvertimeRecord;
}

export interface IUpsertTransferFormProps {
  fromAccountId?: string;
}

export interface IUpsertTransactionRecurringFormProps {
  recurringTransaction?: RecurringTransaction;
  onSaved?: () => void;
}

export interface IUpsertTransactionFormProps {
  transaction?: TransactionListItem;
}

// Escolha do formulário sobre a entrada ser o salário.
export interface ISalaryChoice {
  type: 'income' | 'expense';
  isSalary: boolean;
}

export interface ISalaryChoiceState {
  transactionId: string;
  value: boolean;
}

// Opções que o mock de uma mutation recebe nos testes de formulário.
export interface IMutationMockOptions {
  mutation: Record<'onSuccess', () => void>;
}

export interface IShowMutationMockOptions {
  mutation: Record<'onSuccess', (response: IShownCategoryResponse) => void>;
}

export interface IShownCategoryResponse {
  data: Pick<Category, 'name'>;
}

export interface IHiddenCategoriesMockState {
  isLoading: boolean;
  data?: GetCategoriesHidden200;
}
