'use client';

import { Section } from '@/components/cards/section';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { FN_UTILS_DATE } from '@/lib/date';
import { ProfileConfigFinanceForm } from '@/app/(routes)/(private)/profile/profile-config-finance.form';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { FN_UTILS_STRING } from '@/lib/string';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ptBR } from 'date-fns/locale';
import { Settings, User } from 'lucide-react';
import { useId } from 'react';
import { useProfileAction } from './profile.action';

export default function ProfilePage() {
  const { user, financeDefaultValues } = useProfileAction();
  const nameId = useId();
  const emailId = useId();

  return (
    <Fade>
      <Header title="Perfil" />

      <StaggeredFade
        variant="page"
        className="grid max-w-[760px] content-start gap-3 grid-rows-[auto_auto]"
      >
        <Section Icon={User} title="Informações pessoais">
          <StaggeredFade className="flex flex-col gap-3">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                <AvatarFallback className="bg-highlight text-xl font-semibold text-primary-strong">
                  {FN_UTILS_STRING.avatarUser(user?.name || '')}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xl font-semibold leading-tight">{user?.name}</p>
                {user?.createdAt && (
                  <p className="text-sm text-muted-foreground">
                    Membro desde{' '}
                    {FN_UTILS_DATE.formatInBusinessTZ(
                      user.createdAt,
                      "dd 'de' MMMM 'de' yyyy",
                      ptBR
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor={nameId} className="text-[13px] font-medium text-muted-foreground">
                  Nome completo
                </Label>
                <Input id={nameId} placeholder="Nome completo" value={user?.name} readOnly />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={emailId} className="text-[13px] font-medium text-muted-foreground">
                  Email
                </Label>
                <Input id={emailId} placeholder="Email" value={user?.email} readOnly />
              </div>
            </div>
          </StaggeredFade>
        </Section>

        <Section Icon={Settings} title="Configurações financeiras">
          {user && <ProfileConfigFinanceForm defaultValues={financeDefaultValues} />}
        </Section>
      </StaggeredFade>
    </Fade>
  );
}
