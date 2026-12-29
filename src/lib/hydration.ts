// Para useSyncExternalStore: falso no servidor e na hidratação, verdadeiro depois de montar.
export const subscribeNothing = () => () => {};
export const isClient = () => true;
export const isServer = () => false;
