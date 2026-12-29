import type { User } from '@/api/generated';

// O GET /user/me não devolve googleId: sem isto a atualização apaga o vínculo guardado.
export const keepGoogleLink = (incoming: User, current: User | null): User => {
  if (incoming.googleId || current?.id !== incoming.id || !current.googleId) return incoming;
  return { ...incoming, googleId: current.googleId };
};
