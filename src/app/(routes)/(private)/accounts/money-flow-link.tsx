'use client';

import { cn } from '@/lib/utils';
import type { IMoneyFlowLinkProps } from '@/types/routes-accounts.type';
import type { KeyboardEvent, PointerEvent } from 'react';
import { LINK_TOUCH_WIDTH } from './money-flow.constant';
import { linkHint, linkName } from './money-flow-chart.helpers';

export const MoneyFlowLink = ({
  link,
  from,
  to,
  layer,
  gradientId,
  selected,
  dimmed,
  onSelect,
  onHint,
  onFocusChange,
  onLeave,
}: IMoneyFlowLinkProps) => {
  const toggle = () => {
    if (selected) return onSelect(null);
    onSelect(link.id);
  };
  const show = () => onHint(linkHint(link, from, to));
  const focus = () => {
    onFocusChange(link.id);
    show();
  };
  const blur = () => {
    onFocusChange(null);
    onHint(null);
  };
  // Levantar o dedo também dispara a saída, e apagaria a dica recém-mostrada.
  const handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') onLeave();
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) toggle();
  };

  if (layer === 'control') {
    return (
      <path
        d={link.path}
        role="button"
        tabIndex={0}
        aria-label={linkName(link, from, to)}
        aria-pressed={selected}
        data-dimmed={dimmed}
        // O mouse e o toque usam a faixa desenhada, que fica por baixo dos nomes.
        pointerEvents="none"
        strokeWidth={2}
        className="focus-visible:stroke-ring fill-transparent outline-none"
        onClick={toggle}
        onFocus={focus}
        onBlur={blur}
        onKeyDown={handleKeyDown}
      />
    );
  }

  return (
    <g
      aria-hidden="true"
      data-flow-link={link.id}
      className="group cursor-pointer"
      onClick={toggle}
      onPointerEnter={show}
      onPointerLeave={handlePointerLeave}
    >
      <path
        d={link.path}
        fill={`url(#${gradientId})`}
        className={cn(
          'opacity-45 transition-opacity group-hover:opacity-75',
          selected && 'opacity-75',
          dimmed && 'opacity-10'
        )}
      />
      {link.thickness < LINK_TOUCH_WIDTH && (
        <path d={link.centerPath} fill="none" stroke="transparent" strokeWidth={LINK_TOUCH_WIDTH} />
      )}
    </g>
  );
};
