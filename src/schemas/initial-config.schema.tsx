import { z } from 'zod';

export const buildInitialConfigSchema = (today: string) =>
  z
    .object({
      startDate: z
        .string()
        .min(1, 'Informe o início do período')
        .refine((day) => day <= today, 'O início não pode ser depois de hoje'),
      expectedLastDay: z.string().min(1, 'Informe o fim previsto'),
    })
    .refine((data) => data.expectedLastDay >= data.startDate, {
      message: 'O fim previsto não pode ser antes do início',
      path: ['expectedLastDay'],
    });

export const InitialConfigDefaultValues = {
  startDate: '',
  expectedLastDay: '',
};
