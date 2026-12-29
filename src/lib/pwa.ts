import type { INavigatorStandalone, PwaInstallState } from '@/types/contexts.type';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as INavigatorStandalone).standalone === true;

// O iPad recente se apresenta como Mac: só o toque o denuncia.
const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const platformInstallState = (): PwaInstallState => {
  if (isStandalone()) return 'installed';
  if (isIos()) return 'ios';
  return 'unavailable';
};

// A plataforma não muda com a página aberta: não há o que assinar.
export const subscribePlatform = () => () => {};
export const serverInstallState = (): PwaInstallState => 'checking';
