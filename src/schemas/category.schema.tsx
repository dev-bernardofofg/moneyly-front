import { z } from 'zod';

export const CreateCategorySchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório'),
});

export const CreateCategoryDefaultValues = {
  name: '',
};
