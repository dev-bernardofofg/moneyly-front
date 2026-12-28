'use client';

import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { isHeldOnButton, revealPanel } from '@/lib/panel';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { IMoneyFlowSectionProps } from '@/types/routes-accounts.type';
import { useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  CHECK_IN_LINK_LABEL,
  FLOW_EMPTY_MESSAGE,
  FLOW_ERROR_MESSAGE,
  FLOW_HINT_ALL,
  FLOW_HINT_LEVEL,
  FLOW_LOADING_LABEL,
  lateDataMessage,
  MANUAL_BILLS_NOTE,
} from './accounts.constant';
import { FlowBreadcrumb } from './flow-breadcrumb';
import { MoneyFlowChart } from './money-flow-chart';
import { MoneyFlowPanel } from './money-flow-panel';
import { nodeIdOfParam } from './money-flow-panel.helpers';
import { levelToParam } from './money-flow-trail.helpers';

export const MoneyFlowSection = ({ action }: IMoneyFlowSectionProps) => {
  const { flow, graph, level, selectedId, isListingTransfers, hasError, isStale } = action;
  const cardRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  // undefined: nenhum nível mostrado ainda, e a primeira carga não mexe no foco.
  const shownRef = useRef<string | null>(undefined);
  const isReady = flow !== null;
  const levelKey = levelToParam(level);

  useEffect(() => {
    if (!isReady) return;
    const previous = shownRef.current;
    shownRef.current = levelKey;
    if (previous === undefined || previous === levelKey) return;
    if (levelKey !== null) return backRef.current?.focus();
    const card = cardRef.current;
    let origin: SVGElement | null | undefined;
    if (previous !== null) {
      origin = card?.querySelector<SVGElement>(`[data-flow-node="${nodeIdOfParam(previous)}"]`);
    }
    if (origin) return origin.focus();
    card?.focus();
  }, [isReady, levelKey]);

  const selectOnChart = (id: string | null) => {
    action.select(id);
    if (id) revealPanel(panelRef.current, reducedMotion);
  };

  // Esc desfaz a seleção e só depois sobe um nível.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Evento de portal (dialog, select) sobe pela árvore do React sem estar dentro do bloco.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (isHeldOnButton(event)) return event.preventDefault();
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
    if (!selectedId && !isListingTransfers) return action.back();
    if (panelRef.current?.contains(document.activeElement)) panelRef.current.focus();
    action.dismiss();
  };

  if (!flow || !graph) {
    if (hasError) return <BlockError message={FLOW_ERROR_MESSAGE} onRetry={action.retry} />;
    return <Skeleton className="h-96 w-full rounded-2xl" aria-label={FLOW_LOADING_LABEL} />;
  }

  return (
    // Focável: tocar numa faixa não dá foco a nada, e o Esc precisa continuar valendo.
    <div tabIndex={-1} className="min-w-0 outline-none" onKeyDown={handleKeyDown}>
      {hasError && <BlockError message={FLOW_ERROR_MESSAGE} onRetry={action.retry} />}
      <div
        aria-busy={isStale}
        // Ainda é o período anterior: sem clique nem foco até o novo chegar.
        inert={isStale}
        className={cn(
          'grid grid-cols-1 gap-3 transition-opacity duration-200 motion-reduce:transition-none lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]',
          isStale && 'opacity-60'
        )}
      >
        <div
          ref={cardRef}
          tabIndex={-1}
          data-flow-card
          className="glass flex min-w-0 flex-col rounded-2xl border p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring md:p-5"
        >
          <FlowBreadcrumb
            flow={flow}
            level={level}
            trail={action.trail}
            accounts={action.accounts}
            backRef={backRef}
            onOpen={action.open}
            onBack={action.back}
          />
          {level.kind === 'bills' && (
            <p className="mt-2 text-xs text-muted-foreground">{MANUAL_BILLS_NOTE}</p>
          )}
          <div className="mt-3 flex flex-1 flex-col">
            {graph.links.length > 0 ? (
              <>
                <MoneyFlowChart
                  graph={graph}
                  level={level}
                  selectedId={selectedId}
                  onOpen={action.open}
                  onSelect={selectOnChart}
                  onHint={action.setHint}
                />
                {/* Sobra altura quando o painel é maior: a dica fica no pé do card. */}
                <span aria-hidden className="h-3 shrink-0" />
                <p className="mt-auto min-h-9 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                  {action.hint || (level.kind === 'all' ? FLOW_HINT_ALL : FLOW_HINT_LEVEL)}
                </p>
              </>
            ) : (
              <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <p>{FLOW_EMPTY_MESSAGE}</p>
                {action.lateDay && (
                  <>
                    <p>{lateDataMessage(action.lateDay)}</p>
                    <Link
                      href={ROUTES.CHECK_IN}
                      className="inline-flex min-h-11 items-center font-medium text-primary-strong underline-offset-2 hover:underline"
                    >
                      {CHECK_IN_LINK_LABEL}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <MoneyFlowPanel action={action} flow={flow} graph={graph} panelRef={panelRef} />
      </div>
    </div>
  );
};
