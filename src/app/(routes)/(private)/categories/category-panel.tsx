'use client';

import { cn } from '@/lib/utils';
import type { ICategoryPanelProps } from '@/types/routes-categories.type';
import { Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CategoryActions } from './category-actions';
import { CategoryChip } from './category-chip';
import { CategoryPanelBody } from './category-panel-body';
import { GLOBAL_ORIGIN_LABEL, OWN_ORIGIN_LABEL } from './category.constant';

export const CategoryPanel = ({
  isStale = false,
  onRemove,
  onRetry,
  onSelectPeriod,
  onKeep,
  ...body
}: ICategoryPanelProps) => {
  const { tile } = body;
  const rootRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<Element>(null);
  let origin = GLOBAL_ORIGIN_LABEL;
  if (tile.isOwn) origin = OWN_ORIGIN_LABEL;

  // As colunas podem sair ao trocar o período; só então o foco volta ao painel.
  useEffect(() => {
    if (!columnRef.current || columnRef.current.isConnected) return;
    columnRef.current = null;
    if (document.activeElement === document.body) rootRef.current?.focus({ preventScroll: true });
  });

  const selectPeriod = (periodId: string) => {
    columnRef.current = document.activeElement;
    onSelectPeriod(periodId);
  };

  const retry = () => {
    // O botão sai da tela ao recarregar: sem isto o foco cairia no body.
    rootRef.current?.focus({ preventScroll: true });
    onRetry();
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      aria-busy={isStale}
      // Usar o painel (ou um diálogo dele) fixa a categoria: a ordem pode mudar por baixo.
      onFocusCapture={() => onKeep(tile.id)}
      className={cn(
        'flex min-h-full flex-1 flex-col gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'transition-opacity duration-200 motion-reduce:transition-none',
        isStale && 'opacity-60'
      )}
    >
      <div className="flex items-center gap-3">
        <CategoryChip name={tile.name} className="size-12 rounded-[14px]" />
        <div className="min-w-0">
          <h2 className="text-xl leading-tight font-semibold break-words">{tile.name}</h2>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            {!tile.isOwn && <Lock aria-hidden className="size-3" />}
            {origin}
          </p>
        </div>
      </div>
      <CategoryPanelBody {...body} onSelectPeriod={selectPeriod} onRetry={retry} />
      <CategoryActions key={tile.id} tile={tile} onRemove={onRemove} />
    </div>
  );
};
