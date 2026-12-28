import type {
  IPanelFocus,
  IPanelFocusOrigin,
  IPanelFocusTarget,
} from '@/types/routes-insights.type';
import { focusBack } from '@/lib/panel';
import { useEffect, useRef } from 'react';
import { PANEL_VIEW } from './insights.constant';

// Abrir leva o foco a "Voltar"; fechar devolve para quem abriu.
export const usePanelFocus = (openId: string | null): IPanelFocus => {
  let viewKey: string = PANEL_VIEW.summary;
  if (openId) viewKey = openId;

  const panelRef = useRef<HTMLElement>(null);
  // undefined: chegar com a categoria já aberta não mexe no foco.
  const shownRef = useRef<IPanelFocusTarget>(undefined);
  const originRef = useRef<IPanelFocusOrigin | null>(null);
  const pendingRef = useRef<IPanelFocusTarget | null>(null);
  const fromPanelRef = useRef(false);

  const keepFocus = () => panelRef.current?.focus({ preventScroll: true });

  // O SwapFade só monta o conteúdo novo depois que o antigo sai: o foco espera por ele.
  const settle = () => {
    const pending = pendingRef.current;
    const panel = panelRef.current;
    if (!pending || !panel) return;
    const content = panel.querySelector(`[data-view="${pending.viewKey}"]`);
    if (!content || content.closest('[inert]')) return;
    pendingRef.current = null;

    let target = content.querySelector<HTMLElement>('[data-panel-back]');
    if (pending.viewKey === PANEL_VIEW.summary) {
      const rows = Array.from(content.querySelectorAll<HTMLElement>('[data-category-row]'));
      const row = rows.find((item) => item.dataset.categoryRow === pending.rowId);
      if (row) target = row;
    }
    if (!target) target = panel;
    if (pending.viewKey === PANEL_VIEW.summary) return focusBack(target);
    target.focus({ preventScroll: true });
  };

  const contentRef = (node: HTMLDivElement | null) => {
    if (node) settle();
  };

  const openFromPanel = (categoryId: string) => {
    fromPanelRef.current = true;
    if (!openId) originRef.current = { rowId: categoryId };
  };

  useEffect(() => {
    const previous = shownRef.current;
    shownRef.current = { viewKey, rowId: openId };
    const fromPanel = fromPanelRef.current;
    fromPanelRef.current = false;
    if (!previous || previous.viewKey === viewKey) return;

    const active = document.activeElement;
    const lost = !active || active === document.body;
    const inside = Boolean(panelRef.current?.contains(active));
    pendingRef.current = null;

    if (openId) {
      if (!fromPanel) {
        originRef.current = null;
        if (!inside && !lost) originRef.current = { element: active as HTMLElement };
      }
      pendingRef.current = { viewKey };
    } else {
      // A pessoa está em outro lugar: fica lá.
      if (!inside && !lost) return;
      const origin = originRef.current;
      originRef.current = null;
      if (origin?.element?.isConnected) return focusBack(origin.element);
      let rowId = previous.rowId;
      if (origin?.rowId) rowId = origin.rowId;
      pendingRef.current = { viewKey, rowId };
    }

    // O que tinha o foco está saindo: ele não pode cair no body.
    if (inside || lost) keepFocus();
    settle();
  }, [viewKey, openId]);

  return { panelRef, contentRef, viewKey, keepFocus, openFromPanel };
};
