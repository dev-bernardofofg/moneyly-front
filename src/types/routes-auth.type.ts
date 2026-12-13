import type { z } from 'zod';
import type { SignInSchema, SignUpSchema } from '@/app/(routes)/(public)/auth/auth.schema';

export type SignUpFormValues = z.infer<typeof SignUpSchema>;
export type SignInFormValues = z.infer<typeof SignInSchema>;

export type AuthTab = 'login' | 'register';

export interface AuthTabCopy {
  title: string;
  subtitle: string;
}
