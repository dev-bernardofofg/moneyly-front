import type { FlowLevel } from '@/types/routes-accounts.type';

// Vive fora do componente: quem volta de outra tela pelo navegador reencontra o caminho.
let remembered: FlowLevel[] = [];

export const rememberTrail = (trail: FlowLevel[]): void => {
  remembered = trail;
};

export const recallTrail = (): FlowLevel[] => remembered;
