'use client';

import { SwapFade } from '@/components/motions/swap-fade';
import type { IInsightsPanelProps } from '@/types/routes-insights.type';
import { PANEL_LABEL, PANEL_VIEW } from './insights.constant';
import { PanelCategory } from './panel-category';
import { PanelChanges } from './panel-changes';
import { PanelOthers } from './panel-others';
import { PanelUndetailed } from './panel-undetailed';
import { panelAnnouncement, panelView } from './panel.helpers';
import { usePanelFocus } from './use-panel-focus';

export const InsightsPanel = ({
  insights,
  river,
  categoryId,
  onSelect,
  onOpenEntries,
}: IInsightsPanelProps) => {
  const view = panelView({ insights, river, categoryId });
  const { panelRef, contentRef, viewKey, keepFocus, openFromPanel } = usePanelFocus(view.id);

  const open = (id: string) => {
    openFromPanel(id);
    onSelect(id);
  };
  const back = () => onSelect(null);
  const announcement = panelAnnouncement({ insights, river, view });

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-label={PANEL_LABEL}
      className="glass focus-visible:ring-ring min-w-0 rounded-2xl border p-4 outline-none focus-visible:ring-2"
    >
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <SwapFade swapKey={viewKey}>
        <div ref={contentRef} data-view={viewKey}>
          {view.kind === PANEL_VIEW.summary && (
            <PanelChanges insights={insights} river={river} onSelect={open} />
          )}
          {view.kind === PANEL_VIEW.category && (
            <PanelCategory
              insights={insights}
              river={river}
              categoryId={view.id}
              onBack={back}
              onRetry={keepFocus}
              onOpenEntries={onOpenEntries}
            />
          )}
          {view.kind === PANEL_VIEW.others && (
            <PanelOthers insights={insights} river={river} onSelect={open} onBack={back} />
          )}
          {view.kind === PANEL_VIEW.undetailed && (
            <PanelUndetailed insights={insights} onBack={back} />
          )}
        </div>
      </SwapFade>
    </aside>
  );
};
