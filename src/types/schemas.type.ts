import type { z } from 'zod';
import type { AccountSchema } from '@/schemas/account.schema';
import type { CreateCategorySchema } from '@/schemas/category.schema';
import type { buildInitialConfigSchema } from '@/schemas/initial-config.schema';
import type { buildAdjustPeriodSchema, buildClosePeriodSchema } from '@/schemas/period.schema';
import type { UpsertCompanySchema, UpsertOvertimeSchema } from '@/schemas/overtime.schema';
import type {
  UpsertTransactionSchema,
  UpsertTransactionRecurringSchema,
} from '@/schemas/transaction.schema';
import type { TransferSchema } from '@/schemas/transfer.schema';

export type AccountFormValues = z.infer<typeof AccountSchema>;

export type CreateCategoryFormValues = z.infer<typeof CreateCategorySchema>;

export type InitialConfigFormValues = z.infer<ReturnType<typeof buildInitialConfigSchema>>;

export type ClosePeriodFormValues = z.infer<ReturnType<typeof buildClosePeriodSchema>>;

export type AdjustPeriodFormValues = z.infer<ReturnType<typeof buildAdjustPeriodSchema>>;

export type UpsertCompanyFormValues = z.infer<typeof UpsertCompanySchema>;

export type UpsertOvertimeFormValues = z.infer<typeof UpsertOvertimeSchema>;

export type UpsertTransactionFormValues = z.infer<typeof UpsertTransactionSchema>;

export type UpsertTransactionRecurringFormValues = z.infer<typeof UpsertTransactionRecurringSchema>;

export type TransferFormValues = z.infer<typeof TransferSchema>;
