'use client';

import { isHeldOnButton, revealPanel } from '@/lib/panel';
import type { IRiverSectionProps } from '@/types/routes-insights.type';
import { useReducedMotion } from 'motion/react';
import { useId, useRef, type KeyboardEvent } from 'react';
import { RIVER_TITLE } from './insights.constant';
import { InsightsPanel } from './insights-panel';
import { RiverChart } from './river-chart';
import { RiverLegend } from './river-legend';
import { RiverTable } from './river-table';

export const RiverSection = ({
  insights,
  river,
  categoryId,
  selectableIds,
  selectCategory,
  selectPeriod,
  selectShownPeriod,
}: IRiverSectionProps) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const selectOnChart = (id: string | null) => {
    selectCategory(id);
    if (id) revealPanel(panelRef.current, reducedMotion);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Evento de portal sobe pela árvore do React sem estar dentro do bloco.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (isHeldOnButton(event)) return event.preventDefault();
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
    if (categoryId) selectCategory(null);
  };

  return (
    // Focável: tocar num bloco ou faixa não dá foco a nada, e o Esc precisa continuar valendo.
    <div
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      className="grid min-w-0 grid-cols-1 gap-3 outline-none lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]"
    >
      <section
        aria-labelledby={titleId}
        className="glass flex min-w-0 flex-col gap-3 rounded-2xl border p-4 md:p-5"
      >
        <h2 id={titleId} className="sr-only">
          {RIVER_TITLE}
        </h2>
        <RiverChart
          river={river}
          activeSeriesId={categoryId}
          selectedPeriodId={insights.period.id}
          selectableIds={selectableIds}
          onSelectSeries={selectOnChart}
          onSelectPeriod={selectPeriod}
        />
        <RiverLegend
          river={river}
          activeSeriesId={categoryId}
          selectedPeriodId={insights.period.id}
          onSelectSeries={selectOnChart}
        />
        <RiverTable history={insights.history} />
      </section>
      <div ref={panelRef} className="grid min-w-0 scroll-my-3">
        <InsightsPanel
          insights={insights}
          river={river}
          categoryId={categoryId}
          onSelect={selectCategory}
          onOpenEntries={selectShownPeriod}
        />
      </div>
    </div>
  );
};
