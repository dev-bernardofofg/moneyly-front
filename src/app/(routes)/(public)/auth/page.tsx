'use client';

import { useState } from 'react';

import { SignInForm } from '@/app/(routes)/(public)/auth/(sign-in)/sign-in.form';
import { SignUpForm } from '@/app/(routes)/(public)/auth/(sign-up)/sign-up.form';
import { AuthBrandPanel } from '@/app/(routes)/(public)/auth/auth-brand-panel';
import { Logo } from '@/components/elements/logo';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AuthTab } from '@/types/routes-auth.type';
import { AUTH_TAB_COPY, AUTH_TAB_TRIGGER_CLASS } from './auth.constant';

const AuthPage = () => {
  const [tab, setTab] = useState<AuthTab>('login');
  const copy = AUTH_TAB_COPY[tab];

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AuthBrandPanel />

      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="mx-auto w-full max-w-[400px]">
          <Logo className="mb-8 justify-start md:hidden" lockup="horizontal" animate={false} />

          <h1 className="text-[30px] font-semibold tracking-[-0.02em]">{copy.title}</h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">{copy.subtitle}</p>

          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as AuthTab)}
            className="mt-6 w-full"
          >
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1">
              <TabsTrigger value="login" className={AUTH_TAB_TRIGGER_CLASS}>
                Entrar
              </TabsTrigger>
              <TabsTrigger value="register" className={AUTH_TAB_TRIGGER_CLASS}>
                Criar conta
              </TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-5">
              <SignInForm />
            </TabsContent>
            <TabsContent value="register" className="mt-4">
              <SignUpForm />
            </TabsContent>
          </Tabs>

          <p className="mt-6 text-center text-[13px] text-muted-foreground">
            Seus dados ficam protegidos por criptografia de ponta a ponta.
          </p>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;
