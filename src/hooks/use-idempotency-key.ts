import { useCallback, useRef } from 'react';
import { generateIdempotencyKey } from '@/lib/idempotency';
import type { IIdempotencyKeyState, IUseIdempotencyKeyReturn } from '@/types/hooks.type';

/**
 * Uma chave por envio. Reenviar os mesmos valores (retry depois de timeout, segundo clique) manda a
 * mesma chave e o back devolve o registro já criado; mudar os valores abre outro envio. Chame
 * `renew` quando o envio der certo: sem isso, lançar de novo os mesmos valores devolveria o
 * registro anterior em vez de criar outro.
 */
export const useIdempotencyKey = (): IUseIdempotencyKeyReturn => {
  const state = useRef<IIdempotencyKeyState | null>(null);

  const keyFor = useCallback((payload: unknown) => {
    const signature = JSON.stringify(payload);
    if (state.current === null || state.current.signature !== signature) {
      state.current = { key: generateIdempotencyKey(), signature };
    }
    return state.current.key;
  }, []);

  const renew = useCallback(() => {
    state.current = null;
  }, []);

  return { keyFor, renew };
};
