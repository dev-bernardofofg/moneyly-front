'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { GoogleAuthButton } from '@/components/clickable/google-button';
import { BaseForm } from '@/components/forms/base-form';
import { BaseInput } from '@/components/forms/base-input';
import { SignUpDefaultValues, SignUpSchema } from '@/app/(routes)/(public)/auth/auth.schema';
import type { SignUpFormValues } from '@/types/routes-auth.type';
import { Form } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AuthDivider } from '../auth-divider';
import { useAuthActions } from '../auth.actions';

export const SignUpForm = () => {
  const form = useForm({
    resolver: zodResolver(SignUpSchema),
    defaultValues: SignUpDefaultValues,
  });

  const {
    signUp: { mutate: signUpMutate, isPending: signUpPending },
    google: { mutate: googleMutate, isPending: googlePending },
  } = useAuthActions(form);

  return (
    <Form {...form}>
      <BaseForm
        onSubmit={form.handleSubmit((formData: SignUpFormValues) =>
          signUpMutate({ data: formData })
        )}
      >
        <BaseInput
          control={form.control}
          name="name"
          label="Nome"
          placeholder="Insira seu nome"
          autoFocus
        />
        <BaseInput
          control={form.control}
          name="email"
          label="E-mail"
          placeholder="voce@email.com"
        />
        <BaseInput
          control={form.control}
          name="password"
          label="Senha"
          placeholder="Insira sua senha"
          type="password"
          description="Use pelo menos 8 caracteres."
        />
        <BaseButton isLoading={signUpPending} className="h-12 w-full rounded-xl" type="submit">
          Criar conta
        </BaseButton>

        <AuthDivider />

        <GoogleAuthButton
          onSuccess={(idToken: string) => googleMutate({ data: { idToken } })}
          isLoading={googlePending}
          label="Cadastrar com Google"
        />
      </BaseForm>
    </Form>
  );
};
