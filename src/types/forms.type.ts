import type { Account } from '@/api/generated/types/Account';
import type { TransactionCategory } from '@/api/generated/hooks/moneylyAPI.schemas';
import type { Company, OvertimeRecord, RecurringTransaction, Transaction } from '@/api/generated';

export interface ConfirmActionFormProps {
  onConfirm: () => void;
  title: string;
  description: string;
  trigger: React.ReactNode;
  isLoading?: boolean;

  variant?: 'default' | 'active';
  icon?: React.ReactNode;
}

export interface ClosePeriodFormProps {
  startDate: string;
}

export interface AdjustPeriodFormProps {
  startDate: string;
  expectedEnd: string;
}

export interface InitialConfigFormProps {
  onSuccess: () => void;
}

export interface UpsertAccountFormProps {
  account?: Account;
}

export interface UpsertCategoryFormProps {
  category?: TransactionCategory;
}

export interface UpsertCompanyFormProps {
  company?: Company;
}

export interface UpsertOvertimeFormProps {
  overtimeRecord?: OvertimeRecord;
}

export interface IUpsertTransferFormProps {
  fromAccountId?: string;
}

export interface UpsertTransactionRecurringFormProps {
  recurringTransaction?: RecurringTransaction;
  onSaved?: () => void;
}

export interface UpsertTransactionFormProps {
  transaction?: Transaction;
}

// Escolha do formulário sobre a entrada ser o salário.
export interface SalaryChoice {
  type: 'income' | 'expense';
  isSalary: boolean;
}

export interface SalaryChoiceState {
  transactionId: string;
  value: boolean;
}

// Opções que o mock de uma mutation recebe nos testes de formulário.
export interface IMutationMockOptions {
  mutation: Record<'onSuccess', () => void>;
}
