import type { IElementSize } from '@/types/hooks.type';
import { useEffect, useState } from 'react';

export const useElementSize = <T extends HTMLElement>() => {
  // Estado, e não useRef: o elemento pode entrar na tela depois, quando o carregamento termina.
  const [element, setElement] = useState<T | null>(null);
  const [size, setSize] = useState<IElementSize>();

  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      // Elemento escondido mede zero: fica o último tamanho real.
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return [setElement, size] as const;
};
