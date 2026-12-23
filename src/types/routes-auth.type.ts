import type { z } from 'zod';
import type { SignInSchema } from '@/app/(routes)/(public)/auth/auth.schema';

export type SignInFormValues = z.infer<typeof SignInSchema>;
