'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/auth-provider';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_STRING } from '@/lib/string';
import { ptBR } from 'date-fns/locale';
import { useId } from 'react';
import {
  GOOGLE_LINKED_LABEL,
  MEMBER_PREFIX,
  MEMBER_SINCE_PATTERN,
  SINCE_LABEL,
} from './profile.constant';

export const IdentityPanel = () => {
  const { user } = useAuth();
  const nameId = useId();

  let name = '';
  if (user) name = user.name;
  let since = '';
  if (user?.createdAt) {
    since = FN_UTILS_DATE.formatInBusinessTZ(user.createdAt, MEMBER_SINCE_PATTERN, ptBR);
  }

  return (
    <section
      aria-labelledby={nameId}
      className="glass grid min-w-0 grid-cols-[56px_minmax(0,1fr)] content-center items-center gap-x-3 gap-y-1.5 rounded-2xl border px-3.5 py-3 tablet:flex tablet:flex-col tablet:justify-center tablet:gap-2.5 tablet:px-5 tablet:py-4 tablet:text-center lg:col-start-1 lg:row-start-1"
    >
      <Avatar
        aria-hidden
        className="size-14 ring-2 ring-primary-strong ring-offset-[3px] ring-offset-background tablet:size-[88px]"
      >
        <AvatarFallback className="bg-highlight text-xl font-semibold text-primary-strong tablet:text-3xl">
          {FN_UTILS_STRING.avatarUser(name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 max-w-full">
        <h2 id={nameId} className="truncate text-lg font-semibold leading-tight tablet:text-[22px]">
          {name}
        </h2>
        <p className="text-[13px] text-muted-foreground [overflow-wrap:anywhere] tablet:text-sm">
          {user?.email}
        </p>
      </div>
      <ul className="col-span-full flex flex-wrap gap-x-3.5 gap-y-0.5 text-[13px] font-medium tablet:justify-center">
        {user?.googleId && (
          <li className="flex items-center gap-1.5">
            <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="currentColor">
              <path d="M12 10.2v3.9h5.4c-.24 1.4-1.66 4.1-5.4 4.1-3.25 0-5.9-2.7-5.9-6.2s2.65-6.2 5.9-6.2c1.85 0 3.09.8 3.8 1.47l2.6-2.5C16.74 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.66 0 9.4-3.98 9.4-9.58 0-.64-.07-1.13-.16-1.62z" />
            </svg>
            {GOOGLE_LINKED_LABEL}
          </li>
        )}
        {since && (
          <li>
            {/* sr-only e não hidden: o leitor de tela ouve a frase inteira. */}
            <span className="sr-only tablet:not-sr-only">{MEMBER_PREFIX} </span>
            {SINCE_LABEL} {since}
          </li>
        )}
      </ul>
    </section>
  );
};
