import { z } from 'zod';
import type { AccountFormValues } from '@/types/schemas.type';
import { ACCOUNT_NAME_MAX_LENGTH } from './form-limits.constant';

// BaseSelect devolve o valor como string ("26"); optional() deixa undefined passar sem coerção.
const dayOfMonth = z.coerce.number().int().min(1).max(31).optional();

export const AccountSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nome é obrigatório')
      .max(ACCOUNT_NAME_MAX_LENGTH, `Máximo de ${ACCOUNT_NAME_MAX_LENGTH} caracteres`),
    type: z.enum(['checking', 'credit_card', 'savings']),
    closingDay: dayOfMonth,
    dueDay: dayOfMonth,
    creditLimit: z.string().optional(),
    openingBalance: z.string().optional(),
    openingBalanceDate: z.string().optional(),
    cdiPercent: z
      .string()
      .optional()
      .refine(
        (v) => !v || (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 300),
        'Informe um número inteiro entre 1 e 300'
      ),
  })
  .refine((data) => data.type !== 'credit_card' || data.closingDay !== undefined, {
    message: 'Informe o dia de fechamento',
    path: ['closingDay'],
  })
  .refine((data) => data.type !== 'credit_card' || data.dueDay !== undefined, {
    message: 'Informe o dia de vencimento',
    path: ['dueDay'],
  })
  .refine((data) => data.type === 'credit_card' || data.openingBalance !== '-', {
    message: 'Informe o valor do saldo',
    path: ['openingBalance'],
  })
  .refine(
    (data) => data.type === 'credit_card' || !data.openingBalance || !!data.openingBalanceDate,
    {
      message: 'Informe a data do saldo',
      path: ['openingBalanceDate'],
    }
  );

export const AccountDefaultValues: AccountFormValues = {
  name: '',
  type: 'credit_card',
  closingDay: undefined,
  dueDay: undefined,
  creditLimit: '',
  openingBalance: '',
  openingBalanceDate: '',
  cdiPercent: '',
};
