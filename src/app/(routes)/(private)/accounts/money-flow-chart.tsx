'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { COMPACT_CHART_WIDTH } from '@/constants/chart.constant';
import { useElementSize } from '@/hooks/use-element-size';
import { useIsBelowLg, useIsMobile } from '@/hooks/use-mobile';
import type { IMoneyFlowChartProps, IPlacedLink } from '@/types/routes-accounts.type';
import { motion, useReducedMotion } from 'motion/react';
import { useId, useRef } from 'react';
import { BASE_HEIGHT, CHART_LABEL, FLOW_TONE_COLOR, REVEAL_SECONDS } from './money-flow.constant';
import { linkHint } from './money-flow-chart.helpers';
import { layoutFlow } from './money-flow-layout.helpers';
import { MoneyFlowLink } from './money-flow-link';
import { MoneyFlowNode } from './money-flow-node';
import { levelToParam } from './money-flow-trail.helpers';

export const MoneyFlowChart = ({
  graph,
  level,
  selectedId,
  onOpen,
  onSelect,
  onHint,
}: IMoneyFlowChartProps) => {
  const [boxRef, boxSize] = useElementSize<HTMLDivElement>();
  const isMobile = useIsMobile();
  const touch = useIsBelowLg();
  const focusedLink = useRef<string | null>(null);
  const reducedMotion = useReducedMotion();
  // O useId traz caracteres que quebram o url(#...).
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (!boxSize) {
    return (
      <div ref={boxRef}>
        <Skeleton className="w-full" style={{ height: BASE_HEIGHT }} />
      </div>
    );
  }

  const { width } = boxSize;
  const compact = isMobile || width < COMPACT_CHART_WIDTH;
  const labelsAside = level.kind !== 'all';
  const { height, nodes, links } = layoutFlow(graph, { width, compact, touch, labelsAside });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  // Só o nível remonta o que é animado: selecionar ou redimensionar não repete a entrada.
  const levelKey = String(levelToParam(level));
  const clipId = `${uid}-reveal`;

  // Ao tirar o mouse de uma faixa, a dica volta para a que está com o foco do teclado.
  const restoreHint = () => {
    const focused = links.find((link) => link.id === focusedLink.current);
    if (!focused) return onHint(null);
    onHint(linkHint(focused, byId.get(focused.from)!, byId.get(focused.to)!));
  };
  const rememberFocus = (id: string | null) => {
    focusedLink.current = id;
  };

  const renderLink = (link: IPlacedLink, index: number, layer: 'ribbon' | 'control') => {
    const selected = link.id === selectedId;
    const touchesSelected = link.from === selectedId || link.to === selectedId;
    return (
      <MoneyFlowLink
        key={link.id}
        link={link}
        from={byId.get(link.from)!}
        to={byId.get(link.to)!}
        layer={layer}
        gradientId={`${uid}-${index}`}
        selected={selected}
        dimmed={selectedId !== null && !selected && !touchesSelected}
        onSelect={onSelect}
        onHint={onHint}
        onFocusChange={rememberFocus}
        onLeave={restoreHint}
      />
    );
  };

  return (
    <div ref={boxRef}>
      <svg
        role="group"
        aria-label={CHART_LABEL}
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block overflow-visible"
      >
        <defs>
          {links.map((link, index) => {
            const from = byId.get(link.from)!;
            const to = byId.get(link.to)!;
            return (
              <linearGradient
                key={link.id}
                id={`${uid}-${index}`}
                gradientUnits="userSpaceOnUse"
                x1={from.x}
                x2={to.x}
                y1={0}
                y2={0}
              >
                <stop stopColor={FLOW_TONE_COLOR[from.tone]} />
                <stop offset="1" stopColor={FLOW_TONE_COLOR[to.tone]} />
              </linearGradient>
            );
          })}
          <clipPath id={clipId}>
            <motion.rect
              key={levelKey}
              x={0}
              y={0}
              width={width}
              height={height}
              style={{ originX: 0 }}
              initial={reducedMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: REVEAL_SECONDS, ease: 'easeOut' }}
            />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {links.map((link, index) => renderLink(link, index, 'ribbon'))}
        </g>
        <motion.g
          key={levelKey}
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: REVEAL_SECONDS }}
        >
          {nodes.map((node) => (
            <MoneyFlowNode
              key={node.id}
              node={node}
              compact={compact}
              selected={node.id === selectedId}
              onOpen={onOpen}
              onSelect={onSelect}
            />
          ))}
        </motion.g>
        <g>{links.map((link, index) => renderLink(link, index, 'control'))}</g>
      </svg>
    </div>
  );
};
