import { z } from 'zod';
import {
  AUTH_EMAIL_MAX_LENGTH,
  AUTH_NAME_MAX_LENGTH,
  AUTH_PASSWORD_MAX_LENGTH,
  AUTH_PASSWORD_MIN_LENGTH,
} from './auth.constant';

const EmailSchema = z
  .string()
  .trim()
  .email('Email inválido')
  .max(AUTH_EMAIL_MAX_LENGTH, `Email deve ter no máximo ${AUTH_EMAIL_MAX_LENGTH} caracteres`);

const PasswordMaxSchema = z
  .string()
  .max(AUTH_PASSWORD_MAX_LENGTH, `Senha deve ter no máximo ${AUTH_PASSWORD_MAX_LENGTH} caracteres`);

const NewPasswordSchema = PasswordMaxSchema.min(
  AUTH_PASSWORD_MIN_LENGTH,
  `Senha deve ter no mínimo ${AUTH_PASSWORD_MIN_LENGTH} caracteres`
);

export const SignUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Nome deve ter no mínimo 3 caracteres')
    .max(AUTH_NAME_MAX_LENGTH, `Nome deve ter no máximo ${AUTH_NAME_MAX_LENGTH} caracteres`),
  email: EmailSchema,
  password: NewPasswordSchema,
});

export const SignUpDefaultValues = {
  name: '',
  email: '',
  password: '',
};

export const SignInSchema = z.object({
  email: EmailSchema,
  password: PasswordMaxSchema.min(1, 'Informe sua senha'),
});

export const SignInDefaultValues = {
  email: '',
  password: '',
};
