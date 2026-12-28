import { z } from 'zod';
import { FN_UTILS_DATE } from '@/lib/date';
import { MAX_TAGS, TAG_MAX_LENGTH } from '@/constants/tags.constant';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from './form-limits.constant';

export const UpsertTransactionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Título é obrigatório')
    .max(TITLE_MAX_LENGTH, `Máximo de ${TITLE_MAX_LENGTH} caracteres`),
  type: z.enum(['income', 'expense'], { message: 'Tipo inválido' }),
  amount: z
    .string()
    .min(1, 'Valor é obrigatório')
    .refine((v) => {
      const num = parseFloat(v.replace(/\./g, '').replace(',', '.'));
      return !isNaN(num) && num > 0;
    }, 'Valor deve ser maior que zero'),
  category: z.string().min(1, 'Categoria é obrigatória'),
  // Vazio = conta padrão (o back resolve).
  accountId: z.string().optional(),
  description: z
    .string()
    .max(DESCRIPTION_MAX_LENGTH, `Máximo de ${DESCRIPTION_MAX_LENGTH} caracteres`)
    .optional(),
  tags: z.array(z.string().max(TAG_MAX_LENGTH)).max(MAX_TAGS),
  date: z.string().min(1, 'Data é obrigatória'),
});

export const getUpsertTransactionDefaultValues = () => ({
  title: '',
  type: 'income' as const,
  amount: '',
  category: '',
  accountId: '',
  description: '',
  tags: [] as string[],
  date: FN_UTILS_DATE.today(),
});

export const UpsertTransactionRecurringSchema = z
  .object({
    type: z.enum(['income', 'expense'], { message: 'Tipo inválido' }),
    title: z
      .string()
      .trim()
      .min(1, 'Título é obrigatório')
      .max(TITLE_MAX_LENGTH, `Máximo de ${TITLE_MAX_LENGTH} caracteres`),
    amount: z
      .string()
      .min(1, 'Valor é obrigatório')
      .refine((v) => {
        const num = parseFloat(v.replace(/\./g, '').replace(',', '.'));
        return !isNaN(num) && num > 0;
      }, 'Valor deve ser maior que zero'),
    categoryId: z.string().min(1, 'Categoria é obrigatória'),
    // Vazio = conta padrão (o back resolve).
    accountId: z.string().optional(),
    frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly'], { message: 'Frequência inválida' }),
    dayOfWeek: z.string().optional(),
    dayOfMonth: z.string().optional(),
    description: z
      .string()
      .max(DESCRIPTION_MAX_LENGTH, `Máximo de ${DESCRIPTION_MAX_LENGTH} caracteres`)
      .optional(),
    totalInstallments: z
      .string()
      .optional()
      .refine((v) => !v || (Number.isInteger(Number(v)) && Number(v) >= 1), 'Mínimo 1 parcela'),
    startDate: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.frequency === 'weekly' && !data.dayOfWeek) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Dia da semana é obrigatório',
        path: ['dayOfWeek'],
      });
    }
    if (data.frequency === 'monthly' && !data.dayOfMonth) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Dia do mês é obrigatório',
        path: ['dayOfMonth'],
      });
    }
  });

export const UpsertTransactionRecurringDefaultValues = {
  type: 'expense' as const,
  title: '',
  amount: '',
  categoryId: '',
  accountId: '',
  frequency: 'monthly' as const,
  dayOfWeek: '',
  dayOfMonth: '',
  description: '',
  totalInstallments: '',
  startDate: '',
};
