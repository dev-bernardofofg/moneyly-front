import type { AuthTab, AuthTabCopy } from '@/types/routes-auth.type';

export const AUTH_NAME_MAX_LENGTH = 100;
export const AUTH_EMAIL_MAX_LENGTH = 100;
export const AUTH_PASSWORD_MIN_LENGTH = 8;
export const AUTH_PASSWORD_MAX_LENGTH = 128;

export const AUTH_TAB_PARAM = 'tab';
export const AUTH_NEXT_PARAM = 'next';

export const AUTH_TAB_COPY: Record<AuthTab, AuthTabCopy> = {
  login: { title: 'Entrar', subtitle: 'Use seu e-mail ou continue com o Google.' },
  register: { title: 'Criar conta', subtitle: 'Comece em um minuto. Sem cartão.' },
};

export const AUTH_TAB_TRIGGER_CLASS =
  'h-[38px] rounded-[9px] font-medium text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:font-semibold data-[state=active]:text-primary-foreground data-[state=active]:shadow-none';
