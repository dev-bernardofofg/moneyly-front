import type { z } from 'zod';
import type { AccountSchema } from '@/schemas/account.schema';
import type { CreateCategorySchema } from '@/schemas/category.schema';
import type { InitialConfigSchema } from '@/schemas/initial-config.schema';
import type { UpsertCompanySchema, UpsertOvertimeSchema } from '@/schemas/overtime.schema';
import type {
  UpsertTransactionSchema,
  UpsertTransactionRecurringSchema,
} from '@/schemas/transaction.schema';
import type { TransferSchema } from '@/schemas/transfer.schema';

export type AccountFormValues = z.infer<typeof AccountSchema>;

export type CreateCategoryFormValues = z.infer<typeof CreateCategorySchema>;

export type InitialConfigFormValues = z.infer<typeof InitialConfigSchema>;

export type UpsertCompanyFormValues = z.infer<typeof UpsertCompanySchema>;

export type UpsertOvertimeFormValues = z.infer<typeof UpsertOvertimeSchema>;

export type UpsertTransactionFormValues = z.infer<typeof UpsertTransactionSchema>;

export type UpsertTransactionRecurringFormValues = z.infer<typeof UpsertTransactionRecurringSchema>;

export type TransferFormValues = z.infer<typeof TransferSchema>;
