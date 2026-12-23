import { z } from 'zod';
import { AUTH_EMAIL_MAX_LENGTH, AUTH_PASSWORD_MAX_LENGTH } from './auth.constant';

const EmailSchema = z
  .string()
  .trim()
  .email('Email inválido')
  .max(AUTH_EMAIL_MAX_LENGTH, `Email deve ter no máximo ${AUTH_EMAIL_MAX_LENGTH} caracteres`);

const PasswordMaxSchema = z
  .string()
  .max(AUTH_PASSWORD_MAX_LENGTH, `Senha deve ter no máximo ${AUTH_PASSWORD_MAX_LENGTH} caracteres`);

export const SignInSchema = z.object({
  email: EmailSchema,
  password: PasswordMaxSchema.min(1, 'Informe sua senha'),
});

export const SignInDefaultValues = {
  email: '',
  password: '',
};
