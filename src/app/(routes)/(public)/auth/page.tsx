'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { SignInForm } from '@/app/(routes)/(public)/auth/(sign-in)/sign-in.form';
import { SignUpForm } from '@/app/(routes)/(public)/auth/(sign-up)/sign-up.form';
import { AuthBrandPanel } from '@/app/(routes)/(public)/auth/auth-brand-panel';
import { Logo } from '@/components/elements/logo';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AuthTab } from '@/types/routes-auth.type';
import { AUTH_TAB_COPY, AUTH_TAB_PARAM, AUTH_TAB_TRIGGER_CLASS } from './auth.constant';

const AuthContent = () => {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<AuthTab>(
    searchParams.get(AUTH_TAB_PARAM) === 'register' ? 'register' : 'login'
  );
  const copy = AUTH_TAB_COPY[tab];

  // replaceState evita nova navegação e mantém ?tab= e ?next= no link compartilhável
  const handleTabChange = (value: string) => {
    const nextTab = value as AuthTab;
    setTab(nextTab);
    const params = new URLSearchParams(window.location.search);
    if (nextTab === 'register') params.set(AUTH_TAB_PARAM, nextTab);
    else params.delete(AUTH_TAB_PARAM);
    const query = params.toString();
    let url = window.location.pathname;
    if (query) url = `${url}?${query}`;
    window.history.replaceState(null, '', url);
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AuthBrandPanel />

      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="mx-auto w-full max-w-[400px]">
          <Logo className="mb-8 justify-start md:hidden" lockup="horizontal" animate={false} />

          <h1 className="text-[30px] font-semibold tracking-[-0.02em]">{copy.title}</h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">{copy.subtitle}</p>

          <Tabs value={tab} onValueChange={handleTabChange} className="mt-6 w-full">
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

const AuthPage = () => (
  <Suspense>
    <AuthContent />
  </Suspense>
);

export default AuthPage;
