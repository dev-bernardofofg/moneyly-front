'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { SignInDefaultValues, SignInSchema } from '@/app/(routes)/(public)/auth/auth.schema';
import type { SignInFormValues } from '@/types/routes-auth.type';
import { Form } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AuthDivider } from '../auth-divider';
import { GoogleAuthButton } from '@/components/clickable/google-button';
import { useAuthActions } from '../auth.actions';
import { AUTH_EMAIL_MAX_LENGTH, AUTH_PASSWORD_MAX_LENGTH } from '../auth.constant';

export const SignInForm = () => {
  const form = useForm({
    resolver: zodResolver(SignInSchema),
    defaultValues: SignInDefaultValues,
  });

  const {
    signIn: { mutate: signInMutate, isPending: signInPending },
    google: { mutate: googleMutate, isPending: googlePending },
  } = useAuthActions(form);

  return (
    <Form {...form}>
      <BaseForm
        onSubmit={form.handleSubmit((formData: SignInFormValues) =>
          signInMutate({ data: formData })
        )}
      >
        <BaseInput
          control={form.control}
          name="email"
          label="E-mail"
          placeholder="voce@email.com"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={AUTH_EMAIL_MAX_LENGTH}
          autoFocus
        />
        <BaseInput
          control={form.control}
          name="password"
          label="Senha"
          placeholder="Insira sua senha"
          type="password"
          autoComplete="current-password"
          maxLength={AUTH_PASSWORD_MAX_LENGTH}
        />
        <BaseButton isLoading={signInPending} className="h-12 w-full rounded-xl" type="submit">
          Entrar
        </BaseButton>

        <AuthDivider />

        <GoogleAuthButton
          onSuccess={(idToken: string) => googleMutate({ data: { idToken } })}
          isLoading={googlePending}
        />
      </BaseForm>
    </Form>
  );
};
