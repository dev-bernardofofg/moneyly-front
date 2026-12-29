'use client';

import { usePostAuthLogoutAll } from '@/api/generated/hooks/auth/auth';
import { useAuth } from '@/contexts/auth-provider';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { toastError } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SessionAction } from '@/types/routes-profile.type';
import { Loader2, LogOut, MonitorSmartphone } from 'lucide-react';
import { useId, useState } from 'react';
import {
  SESSION_BUTTON_CLASS,
  SESSION_ICON_CLASS,
  SESSION_TITLE,
  SIGN_OUT_ALL_CONFIRM_DESCRIPTION,
  SIGN_OUT_ALL_CONFIRM_TITLE,
  SIGN_OUT_ALL_ERROR_MESSAGE,
  SIGN_OUT_ALL_HINT,
  SIGN_OUT_ALL_REST_LABEL,
  SIGN_OUT_ALL_SHORT_LABEL,
  SIGN_OUT_HINT,
  SIGN_OUT_LABEL,
  SIGNING_OUT_ALL_LABEL,
  SIGNING_OUT_LABEL,
} from './profile.constant';

export const SessionPanel = () => {
  const headingId = useId();
  const leaveLabelId = useId();
  const leaveHintId = useId();
  const leaveAllLabelId = useId();
  const leaveAllHintId = useId();
  const { signOut } = useAuth();
  const [action, setAction] = useState<SessionAction | null>(null);
  const { mutate: revokeSessions } = usePostAuthLogoutAll({
    mutation: {
      // Sem rede tem que falhar, não ficar na fila para sair depois.
      networkMode: 'always',
      onSuccess: () => void signOut(),
      onError: () => {
        toastError(SIGN_OUT_ALL_ERROR_MESSAGE);
        setAction(null);
      },
    },
  });
  const busy = action !== null;
  let progress = '';
  if (action === 'current') progress = SIGNING_OUT_LABEL;
  if (action === 'all') progress = SIGNING_OUT_ALL_LABEL;

  const leave = () => {
    if (busy) return;
    setAction('current');
    void signOut();
  };

  const leaveAll = () => {
    if (busy) return;
    setAction('all');
    revokeSessions();
  };

  return (
    <section
      aria-labelledby={headingId}
      className="glass flex min-w-0 flex-col gap-2 rounded-2xl border p-3 tablet:col-start-2 tablet:row-start-1 lg:col-start-1 lg:row-start-2"
    >
      <h2 id={headingId} className="px-1 text-[17px] font-semibold">
        {SESSION_TITLE}
      </h2>
      {/* Trocar o nome do botão focado não é anunciado; a região precisa existir antes. */}
      <span role="status" className="sr-only">
        {progress}
      </span>
      <div className="grid grid-cols-2 gap-2 tablet:grid-cols-1">
        {/* aria-disabled em vez de disabled: o foco fica no botão enquanto a ação corre. */}
        <button
          type="button"
          aria-labelledby={leaveLabelId}
          aria-describedby={leaveHintId}
          aria-disabled={busy}
          aria-busy={action === 'current'}
          className={SESSION_BUTTON_CLASS}
          onClick={leave}
        >
          <span aria-hidden className={SESSION_ICON_CLASS}>
            {action === 'current' ? (
              <Loader2 className="size-5 animate-spin motion-reduce:animate-none" />
            ) : (
              <LogOut className="size-5" />
            )}
          </span>
          <span className="min-w-0">
            <span id={leaveLabelId} className="block text-sm font-semibold tablet:text-[15px]">
              {action === 'current' ? SIGNING_OUT_LABEL : SIGN_OUT_LABEL}
            </span>
            <span
              id={leaveHintId}
              className="sr-only text-xs text-muted-foreground tablet:not-sr-only tablet:block"
            >
              {SIGN_OUT_HINT}
            </span>
          </span>
        </button>
        <ConfirmActionForm
          title={SIGN_OUT_ALL_CONFIRM_TITLE}
          description={SIGN_OUT_ALL_CONFIRM_DESCRIPTION}
          icon={<LogOut className="size-4" />}
          onConfirm={leaveAll}
          trigger={
            <button
              type="button"
              aria-labelledby={leaveAllLabelId}
              aria-describedby={leaveAllHintId}
              aria-disabled={busy}
              aria-busy={action === 'all'}
              className={cn(SESSION_BUTTON_CLASS, 'text-expense-strong')}
              // O Radix não abre o diálogo num clique já cancelado.
              onClick={(event) => {
                if (busy) event.preventDefault();
              }}
            >
              <span aria-hidden className={SESSION_ICON_CLASS}>
                {action === 'all' ? (
                  <Loader2 className="size-5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <MonitorSmartphone className="size-5" />
                )}
              </span>
              <span className="min-w-0">
                <span
                  id={leaveAllLabelId}
                  className="block text-sm font-semibold tablet:text-[15px]"
                >
                  {action === 'all' ? (
                    SIGNING_OUT_ALL_LABEL
                  ) : (
                    <>
                      {SIGN_OUT_ALL_SHORT_LABEL}{' '}
                      {/* sr-only e não hidden: o nome do botão continua completo. */}
                      <span className="sr-only tablet:not-sr-only">{SIGN_OUT_ALL_REST_LABEL}</span>
                    </>
                  )}
                </span>
                <span
                  id={leaveAllHintId}
                  className="sr-only text-xs text-muted-foreground tablet:not-sr-only tablet:block"
                >
                  {SIGN_OUT_ALL_HINT}
                </span>
              </span>
            </button>
          }
        />
      </div>
    </section>
  );
};
