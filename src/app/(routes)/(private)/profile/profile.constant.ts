import { Check, Share, SquarePlus } from 'lucide-react';
import type { PwaInstallState } from '@/types/contexts.type';
import type { ShortcutBlockTone } from '@/types/routes-profile.type';

export const VISIBLE_ACCOUNTS = 3;
export const VISIBLE_ACCOUNTS_WITH_MORE = 2;
export const VISIBLE_COMPANIES = 3;
export const OTHER_COMPANIES_KEY = 'others';
export const OTHER_COMPANIES_LABEL = 'Outras';
export const DAY_MONTH_PATTERN = 'dd/MM';

export const SHORTCUT_BLOCK_TONES: Record<ShortcutBlockTone, string> = {
  income: 'bg-income/15 text-income-strong',
  expense: 'bg-expense/15 text-expense-strong',
  highlight: 'border border-border bg-highlight text-primary-strong',
  muted: 'bg-muted',
  empty:
    'items-center justify-center whitespace-normal border border-dashed border-input text-center text-[13px] font-semibold text-primary-strong',
};

// Lado a lado que não cabe quebra em duas linhas: o respiro e a fonte são o que as deixa caber.
export const PAIRED_BLOCK_CLASS = 'pt-0 pb-0.5 tablet:pt-0 tablet:pb-1';
export const PAIRED_AMOUNT_CLASS = 'text-[13px] font-bold tabular-nums xl:text-[16px]';

export const ACCOUNTS_SHORTCUT_TITLE = 'Contas';
export const RECURRING_SHORTCUT_TITLE = 'Recorrentes';
export const OVERTIME_SHORTCUT_TITLE = 'Horas extras';
export const CATEGORIES_SHORTCUT_TITLE = 'Categorias';

export const RETRY_LABEL = 'Tentar de novo';
export const UNAVAILABLE_LABEL = '— indisponível';
export const retryShortcutLabel = (title: string) => `${RETRY_LABEL}: ${title}`;
export const loadingShortcutLabel = (title: string) => `Carregando ${title}`;

export const ADD_ACCOUNT_LABEL = '+ Cadastrar conta';
export const UNTIL_PREFIX = 'até';
export const LATE_ACCOUNT_SPOKEN = 'atrasada';
export const hiddenOnTimeLabel = (count: number) => `+${count} em dia`;
export const hiddenAccountsLabel = (count: number) => `+${count} contas`;

export const ADD_RECURRING_LABEL = '+ Cadastrar a primeira';
export const RECURRING_INCOME_LABEL = 'entram';
export const RECURRING_EXPENSE_LABEL = 'saem';
export const activeRecurringLabel = (count: number) => `${count} ativas`;
export const NEXT_RECURRING_PREFIX = 'Próxima:';
export const nextRecurringDayLabel = (day: string) => ` em ${day}`;

export const ADD_OVERTIME_LABEL = '+ Registrar hora extra';
export const SO_FAR_LABEL = 'até agora';
export const thanMonthLabel = (month: string) => ` que ${month}.`;

export const ADD_CATEGORY_LABEL = '+ Criar a sua';
export const OWN_CATEGORIES_LABEL = 'suas';
export const APP_CATEGORIES_LABEL = 'do app';

export const PAGE_TITLE = 'Perfil';
export const SHORTCUTS_LABEL = 'Configurado em outras telas';
// Abaixo de 390 px o ícone decorativo sai: senão o status quebra e a linha cresce.
export const SETTING_ICON_CLASS =
  'flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted max-[390px]:hidden';
export const SETTING_LINE_CLASS = 'flex min-h-11 items-center gap-2 tablet:gap-3';
export const SETTING_ROW_CLASS = 'border-t border-border py-2 tablet:py-3.5';

export const GOOGLE_LINKED_LABEL = 'Google vinculado';
export const MEMBER_PREFIX = 'Membro';
export const SINCE_LABEL = 'desde';
export const MEMBER_SINCE_PATTERN = "MMM'.' yyyy";

export const DEVICE_TITLE = 'Neste dispositivo';
export const APPEARANCE_TITLE = 'Aparência';
export const DARK_THEME = 'dark';
export const FOLLOWS_SYSTEM_LABEL = 'Segue o sistema, hoje';
export const ALWAYS_LABEL = 'Sempre';
export const LIGHT_WORD = 'claro';
export const DARK_WORD = 'escuro';

export const PUSH_TITLE = 'Notificações';
export const PUSH_HINT = 'O aviso vem sem valores na tela bloqueada.';
export const PUSH_CHECKING_LABEL = 'Verificando…';
export const PUSH_ON_LABEL = 'Ativas neste dispositivo';
export const PUSH_OFF_LABEL = 'Desligadas';
export const PUSH_ENABLING_LABEL = 'Ativando…';
export const PUSH_DISABLING_LABEL = 'Desativando…';
export const PUSH_DENIED_LABEL = 'Bloqueadas no navegador';
export const PUSH_DENIED_HINT = 'Libere no cadeado da barra de endereço.';
export const PUSH_UNAVAILABLE_LABEL = 'Indisponível neste navegador';
export const PUSH_UNAVAILABLE_HINT = 'Tente em outro navegador.';
export const PUSH_IOS_LABEL = 'Disponível depois de instalar o app';
export const PUSH_IOS_HINT = 'No iPhone, instale o app primeiro.';

export const INSTALL_TITLE = 'Instalar o app';
export const INSTALL_LABEL = 'Instalar';
export const INSTALLING_LABEL = 'Instalando…';
export const HOW_TO_INSTALL_LABEL = 'Como instalar';
export const INSTALL_STATUS_LABELS: Record<PwaInstallState, string> = {
  checking: 'Verificando…',
  available: 'Abre direto pelo ícone',
  ios: 'No iPhone são três toques',
  installed: 'Instalado neste dispositivo',
  unavailable: 'O navegador não ofereceu instalação',
};
export const IOS_DIALOG_TITLE = 'Instalar no iPhone';
export const IOS_DIALOG_CLOSE_LABEL = 'Entendi';
export const IOS_STEPS = [
  { id: 'share', Icon: Share, text: '1. Toque em Compartilhar no Safari' },
  { id: 'add', Icon: SquarePlus, text: '2. Escolha “Adicionar à Tela de Início”' },
  { id: 'confirm', Icon: Check, text: '3. Confirme em “Adicionar”' },
] as const;

export const SESSION_TITLE = 'Sessão';
export const SIGN_OUT_LABEL = 'Sair';
export const SIGNING_OUT_LABEL = 'Saindo…';
export const SIGN_OUT_HINT = 'Só deste dispositivo';
export const SIGN_OUT_ALL_SHORT_LABEL = 'Sair de todos';
export const SIGN_OUT_ALL_REST_LABEL = 'os dispositivos';
export const SIGNING_OUT_ALL_LABEL = 'Encerrando…';
export const SIGN_OUT_ALL_HINT = 'Inclusive este';
export const SIGN_OUT_ALL_CONFIRM_TITLE = 'Sair de todos os dispositivos?';
export const SIGN_OUT_ALL_CONFIRM_DESCRIPTION =
  'Este dispositivo também sai. Os outros perdem o acesso em até 15 minutos, e os avisos ativados neles continuam até serem desligados lá.';
export const SIGN_OUT_ALL_ERROR_MESSAGE = 'Não foi possível encerrar as sessões';
export const SESSION_BUTTON_CLASS =
  'flex min-h-14 w-full min-w-0 items-center gap-2 rounded-xl border border-border px-2 py-1.5 text-left hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-progress aria-disabled:opacity-65 tablet:gap-3 tablet:px-2.5';
export const SESSION_ICON_CLASS =
  'flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted tablet:size-10';
