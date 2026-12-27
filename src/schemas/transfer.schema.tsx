import { z } from 'zod';
import { FN_UTILS_DATE } from '@/lib/date';
import { DESCRIPTION_MAX_LENGTH } from './form-limits.constant';

export const TransferSchema = z
  .object({
    fromAccountId: z.string().min(1, 'Escolha a conta de origem'),
    toAccountId: z.string().min(1, 'Escolha a conta de destino'),
    amount: z
      .string()
      .min(1, 'Valor é obrigatório')
      .refine((v) => Number(v.replace(/\D/g, '')) > 0, 'Valor deve ser maior que zero'),
    date: z.string().min(1, 'Data é obrigatória'),
    description: z
      .string()
      .max(DESCRIPTION_MAX_LENGTH, `Máximo de ${DESCRIPTION_MAX_LENGTH} caracteres`)
      .optional(),
  })
  .refine((data) => data.fromAccountId !== data.toAccountId, {
    message: 'Escolha contas diferentes',
    path: ['toAccountId'],
  });

export const getTransferDefaultValues = (fromAccountId = '') => ({
  fromAccountId,
  toAccountId: '',
  amount: '',
  date: FN_UTILS_DATE.today(),
  description: '',
});
