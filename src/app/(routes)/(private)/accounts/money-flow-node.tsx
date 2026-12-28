'use client';

import { visibleAmount } from '@/lib/chart';
import { cn } from '@/lib/utils';
import type { IMoneyFlowNodeProps } from '@/types/routes-accounts.type';
import type { KeyboardEvent } from 'react';
import {
  COMPACT_NODE_WIDTH,
  FLOW_TONE_COLOR,
  LABEL_GAP,
  LABEL_LINE_HEIGHT,
  NODE_WIDTH,
  REMOVED_SUFFIX,
} from './money-flow.constant';
import {
  hasRemovedLine,
  isAccountName,
  labelSizes,
  nodeName,
  visibleName,
} from './money-flow-chart.helpers';
import { extraSideHeight, labelAnchorX, labelBlockHeight } from './money-flow-labels.helpers';
import { isLevelAccount } from './money-flow-parts.helpers';

export const MoneyFlowNode = ({
  node,
  compact,
  selected,
  onOpen,
  onSelect,
}: IMoneyFlowNodeProps) => {
  // A conta do próprio nível é só um rótulo: não abre nem seleciona.
  const isButton = !isLevelAccount(node);
  const highlighted = isAccountName(node);
  const selectable = !node.opens && isButton;
  let role: string | undefined;
  let tabIndex: number | undefined;
  let label: string | undefined;
  if (isButton) {
    role = 'button';
    tabIndex = 0;
    label = nodeName(node);
  }
  let nodeWidth = NODE_WIDTH;
  if (compact) nodeWidth = COMPACT_NODE_WIDTH;
  const sizes = labelSizes(node, compact);

  const anchorX = labelAnchorX(node, nodeWidth);
  // Acima: a última linha encosta na barra. Ao lado: as linhas em volta do meio dela.
  let nameY = node.y - labelBlockHeight(node, compact) + LABEL_LINE_HEIGHT - LABEL_GAP / 2;
  if (node.labelSide !== 'above') {
    nameY = node.y + (node.height - LABEL_GAP - extraSideHeight(node, node.labelSide, compact)) / 2;
  }
  const isRemoved = hasRemovedLine(node, node.labelSide, compact);
  let amountY = nameY + LABEL_LINE_HEIGHT;
  if (isRemoved) amountY += LABEL_LINE_HEIGHT;

  const activate = () => {
    if (node.opens) return onOpen(node.opens);
    if (selected) return onSelect(null);
    onSelect(node.id);
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) activate();
  };

  return (
    <g
      role={role}
      tabIndex={tabIndex}
      aria-label={label}
      aria-pressed={selectable ? selected : undefined}
      data-flow-node={node.id}
      // Sem toque próprio, o rótulo deixa a faixa que passa por baixo ser tocada.
      pointerEvents={isButton ? undefined : 'none'}
      className={cn('outline-none', isButton && 'group cursor-pointer')}
      onClick={isButton ? activate : undefined}
      onKeyDown={isButton ? handleKeyDown : undefined}
    >
      <rect
        x={node.hitX}
        y={node.slotY}
        width={node.hitWidth}
        height={node.slotHeight}
        rx={9}
        strokeWidth={2}
        // Só o realce e o anel de foco: quem recebe o toque são as áreas abaixo.
        pointerEvents="none"
        className="group-hover:fill-foreground/10 group-focus-visible:stroke-ring fill-transparent"
      />
      {node.hitAreas.map((area) => (
        <rect
          key={area.y}
          data-flow-hit
          x={area.x}
          y={area.y}
          width={area.width}
          height={area.height}
          fill="transparent"
        />
      ))}
      <rect
        x={node.x}
        y={node.y}
        width={nodeWidth}
        height={node.height}
        rx={Math.min(4, node.height / 2)}
        fill={FLOW_TONE_COLOR[node.tone]}
        strokeWidth={2}
        className={cn(selected && 'stroke-foreground')}
      />
      {/* O contorno da cor do fundo mantém o nome legível sobre uma faixa. */}
      <text
        x={anchorX}
        textAnchor={node.labelAnchor}
        strokeWidth={3}
        strokeLinejoin="round"
        paintOrder="stroke"
        className="stroke-background/80"
      >
        <tspan
          x={anchorX}
          y={nameY}
          fontSize={sizes.name}
          fontWeight={600}
          className={cn('fill-foreground', highlighted && 'fill-primary-strong font-bold')}
        >
          {visibleName(node, sizes.name, compact)}
        </tspan>
        {isRemoved && (
          <tspan
            x={anchorX}
            y={nameY + LABEL_LINE_HEIGHT}
            fontSize={sizes.amount}
            className="fill-muted-foreground"
          >
            {REMOVED_SUFFIX}
          </tspan>
        )}
        {node.showAmount && (
          <tspan
            x={anchorX}
            y={amountY}
            fontSize={sizes.amount}
            className="fill-muted-foreground tabular-nums"
          >
            {visibleAmount(node.amount, compact)}
          </tspan>
        )}
      </text>
    </g>
  );
};
