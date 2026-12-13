import { useEffect, useState } from 'react';

/** true enquanto a pessoa rola para baixo; volta a false ao rolar para cima. */
export const useHideOnScroll = (threshold: number) => {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const lastTopByScroller = new WeakMap<HTMLElement, number>();

    const onScroll = (event: Event) => {
      const scroller = event.target;
      if (!(scroller instanceof HTMLElement)) return;
      // Rolagem de dialog, sheet ou menu (portais fora do <main>) não conta: fechado o dialog,
      // numa página curta não haveria como rolar para cima e trazer o botão de volta.
      if (!scroller.closest('main')) return;
      const top = scroller.scrollTop;
      const lastTop = lastTopByScroller.get(scroller);
      if (lastTop === undefined) {
        lastTopByScroller.set(scroller, top);
        return;
      }
      const delta = top - lastTop;
      // Só troca de estado depois de um deslocamento real: o toque treme alguns px nos dois sentidos.
      if (Math.abs(delta) < threshold) return;
      lastTopByScroller.set(scroller, top);
      setHidden(delta > 0);
    };

    // scroll não borbulha: a captura no document pega o contêiner de rolagem de qualquer página.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, [threshold]);

  return hidden;
};
