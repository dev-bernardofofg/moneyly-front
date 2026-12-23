import { Suspense } from 'react';

import { SignInForm } from '@/app/(routes)/(public)/auth/(sign-in)/sign-in.form';
import { AuthBrandPanel } from '@/app/(routes)/(public)/auth/auth-brand-panel';
import { Logo } from '@/components/elements/logo';
import { AUTH_COPY } from './auth.constant';

const AuthPage = () => (
  <div className="flex min-h-screen w-full bg-background">
    <AuthBrandPanel />

    <main className="flex flex-1 items-center justify-center px-6 py-10">
      <div className="mx-auto w-full max-w-[400px]">
        <Logo className="mb-8 justify-start md:hidden" lockup="horizontal" animate={false} />

        <h1 className="text-[30px] font-semibold tracking-[-0.02em]">{AUTH_COPY.title}</h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{AUTH_COPY.subtitle}</p>

        <div className="mt-6">
          {/* O formulário lê ?next= com useSearchParams, que exige Suspense no prerender */}
          <Suspense>
            <SignInForm />
          </Suspense>
        </div>

        <p className="mt-6 text-center text-[13px] text-muted-foreground">
          Seus dados ficam protegidos por criptografia de ponta a ponta.
        </p>
      </div>
    </main>
  </div>
);

export default AuthPage;
