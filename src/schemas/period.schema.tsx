import type { IPeriodBounds } from '@/types/period.type';
import { z } from 'zod';

// Os dias são yyyy-MM-dd: a comparação de texto já é cronológica.
export const buildClosePeriodSchema = ({ startDay, today }: IPeriodBounds) =>
  z
    .object({
      lastDay: z
        .string()
        .min(1, 'Informe o último dia')
        .refine((day) => day >= startDay, 'O último dia não pode ser antes do início')
        .refine((day) => day <= today, 'O último dia não pode ser depois de hoje'),
      expectedLastDay: z.string().min(1, 'Informe o fim previsto'),
    })
    .refine((data) => data.expectedLastDay > data.lastDay, {
      message: 'O fim previsto deve ser depois do último dia',
      path: ['expectedLastDay'],
    });

export const buildAdjustPeriodSchema = (startDay: string) =>
  z.object({
    expectedLastDay: z
      .string()
      .min(1, 'Informe o fim previsto')
      .refine((day) => day >= startDay, 'O fim previsto não pode ser antes do início'),
  });
