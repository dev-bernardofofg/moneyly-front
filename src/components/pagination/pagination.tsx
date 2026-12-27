'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  PAGINATION_LIMIT_OPTIONS,
  PAGINATION_MOBILE_BAR_HEIGHT,
  PAGINATION_NAV_BUTTON_CLASS,
  PAGINATION_TABLET_BAR_HEIGHT,
} from '@/components/pagination/pagination.constant';
import { getPaginationItems } from '@/components/pagination/pagination.util';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { useEffect } from 'react';
import type { IPaginationProps } from '@/types/components-pagination.type';

export function Pagination({
  page,
  limit,
  total,
  itemLabel = 'itens',
  limitOptions = PAGINATION_LIMIT_OPTIONS,
  onPageChange,
  onLimitChange,
}: IPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const isFirst = page <= 1;
  const isLast = page >= totalPages;
  const isMobile = useIsMobile();
  const barHeight = isMobile ? PAGINATION_MOBILE_BAR_HEIGHT : PAGINATION_TABLET_BAR_HEIGHT;

  // O FAB sobe para ficar acima da barra (ver fab-speed-dial.tsx).
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--pagination-offset', `${barHeight}px`);
    return () => {
      root.style.removeProperty('--pagination-offset');
    };
  }, [barHeight]);

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      onPageChange?.({ page: newPage, limit });
    }
  };

  const changeLimit = (newLimit: number) => {
    if (newLimit === limit) return;
    if (onLimitChange) onLimitChange(newLimit);
    else onPageChange?.({ page: 1, limit: newLimit });
  };

  return (
    <nav
      aria-label="Paginação"
      className={cn(
        'fixed right-0 left-[var(--sidebar-offset,0px)] z-30 border-t border-border bg-card/84 backdrop-blur-[14px]',
        'bottom-[68px] h-[72px] px-3 tablet:bottom-0 tablet:h-[76px] tablet:px-5',
        'shadow-[0_-12px_32px_rgba(0,0,0,0.25)]'
      )}
    >
      {/* Celular: ‹ intervalo e página › com o seletor num menu */}
      <div className="flex h-full items-center justify-between gap-2 tablet:hidden">
        <Button
          variant="ghost"
          className={PAGINATION_NAV_BUTTON_CLASS}
          onClick={() => goToPage(page - 1)}
          disabled={isFirst}
          aria-label="Página anterior"
        >
          <ChevronLeft className="size-5" />
        </Button>

        <div className="flex min-w-0 flex-1 flex-col items-center leading-tight">
          <span className="text-sm text-muted-foreground tabular-nums">
            <strong className="font-semibold text-foreground">
              {startItem}–{endItem}
            </strong>{' '}
            de {total}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            Página {page} de {totalPages}
          </span>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1 rounded-xl text-xs">
              {limit} por página
              <ChevronDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <DropdownMenuRadioGroup
              value={String(limit)}
              onValueChange={(value) => changeLimit(Number(value))}
            >
              {limitOptions.map((option) => (
                <DropdownMenuRadioItem key={option} value={String(option)}>
                  {option} por página
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant={isLast ? 'ghost' : 'default'}
          className={PAGINATION_NAV_BUTTON_CLASS}
          onClick={() => goToPage(page + 1)}
          disabled={isLast}
          aria-label="Próxima página"
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>

      {/* Tablet e desktop: intervalo, páginas e itens por página */}
      <div className="hidden h-full grid-cols-[1fr_auto_1fr] items-center gap-4 tablet:grid">
        <span className="truncate text-sm text-muted-foreground tabular-nums">
          <span className="hidden md:inline">Mostrando </span>
          <strong className="font-semibold text-foreground">
            {startItem}–{endItem}
          </strong>{' '}
          de <strong className="font-semibold text-foreground">{total}</strong>
          <span className="hidden md:inline"> {itemLabel}</span>
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            className={PAGINATION_NAV_BUTTON_CLASS}
            onClick={() => goToPage(1)}
            disabled={isFirst}
            aria-label="Primeira página"
          >
            <ChevronsLeft className="size-[18px]" />
          </Button>
          <Button
            variant="ghost"
            className={PAGINATION_NAV_BUTTON_CLASS}
            onClick={() => goToPage(page - 1)}
            disabled={isFirst}
            aria-label="Página anterior"
          >
            <ChevronLeft className="size-[18px]" />
          </Button>

          {getPaginationItems(page, totalPages).map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden
                className="flex size-10 items-center justify-center text-muted-foreground"
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? 'default' : 'ghost'}
                className={cn(PAGINATION_NAV_BUTTON_CLASS, 'text-sm tabular-nums')}
                onClick={() => goToPage(item)}
                aria-label={`Página ${item}`}
                aria-current={item === page ? 'page' : undefined}
              >
                {item}
              </Button>
            )
          )}

          <Button
            variant="ghost"
            className={PAGINATION_NAV_BUTTON_CLASS}
            onClick={() => goToPage(page + 1)}
            disabled={isLast}
            aria-label="Próxima página"
          >
            <ChevronRight className="size-[18px]" />
          </Button>
          <Button
            variant="ghost"
            className={PAGINATION_NAV_BUTTON_CLASS}
            onClick={() => goToPage(totalPages)}
            disabled={isLast}
            aria-label="Última página"
          >
            <ChevronsRight className="size-[18px]" />
          </Button>
        </div>

        <div className="flex items-center justify-end gap-3">
          <span
            id="pagination-limit-label"
            className="sr-only text-sm text-muted-foreground md:not-sr-only"
          >
            Itens por página
          </span>
          <div
            role="radiogroup"
            aria-labelledby="pagination-limit-label"
            className="flex rounded-xl border border-border p-1"
          >
            {limitOptions.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={option === limit}
                onClick={() => changeLimit(option)}
                className={cn(
                  'h-8 min-w-10 rounded-[9px] px-2 text-sm tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                  option === limit
                    ? 'bg-muted font-semibold text-foreground'
                    : 'font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
