'use client';

import { Logo } from '@/components/elements/logo';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { SignInForm } from '@/app/(routes)/(public)/auth/(sign-in)/sign-in.form';
import { SignUpForm } from '@/app/(routes)/(public)/auth/(sign-up)/sign-up.form';
import { AuthFloatingElements } from '@/app/(routes)/(public)/auth/auth-floating-elements';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const AuthPage = () => {
  return (
    <div className="relative w-full min-h-screen flex items-center justify-center overflow-hidden">
      <AuthFloatingElements />

      <div className="w-full max-w-md relative z-30 px-4">
        <Card className="rounded-[20px] bg-card">
          <CardHeader className="text-center space-y-4 pb-8">
            <StaggeredFade>
              <Logo className="w-full" />
              <div className="space-y-2">
                <CardTitle className="text-3xl font-semibold tracking-[-0.02em] text-foreground">
                  Moneyly
                </CardTitle>
                <CardDescription className="text-base transition-colors duration-300 text-muted-foreground">
                  Saiba quanto pode gastar até receber novamente
                </CardDescription>
              </div>
            </StaggeredFade>
          </CardHeader>

          <CardContent className="space-y-6">
            <Tabs defaultValue="login" className="w-full">
              <StaggeredFade>
                <TabsList className="grid h-auto w-full grid-cols-2 gap-0 rounded-xl border border-border bg-card p-1">
                  <TabsTrigger
                    value="login"
                    className="h-[38px] rounded-[9px] font-medium text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                  >
                    Entrar
                  </TabsTrigger>
                  <TabsTrigger
                    value="register"
                    className="h-[38px] rounded-[9px] font-medium text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"
                  >
                    Criar conta
                  </TabsTrigger>
                </TabsList>
                <div>
                  <TabsContent value="login">
                    <SignInForm />
                  </TabsContent>
                  <TabsContent value="register">
                    <SignUpForm />
                  </TabsContent>
                </div>
                <div className="text-center mt-6">
                  <p className="text-sm transition-colors duration-300 text-muted-foreground">
                    Protegido por criptografia de ponta a ponta
                  </p>
                </div>
              </StaggeredFade>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;
