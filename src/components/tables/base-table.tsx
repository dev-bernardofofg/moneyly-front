'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Fragment } from 'react';
import { ArrowDown, ChevronsUpDown, Loader2, Table2Icon } from 'lucide-react';
import Link from 'next/link';

import { Pagination } from '@/components/pagination/pagination';
import { RowActionsMenu } from '@/components/tables/row-actions-menu';
import {
  TABLE_ROW_STAGGER_MAX,
  TABLE_ROW_STAGGER_STEP,
} from '@/components/tables/base-table.constant';
import { EmptyState } from '@/components/states/empty-state';
import { PaginationType } from '@/types/pagination.type';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { IBaseTableProps } from '@/types/components-tables.type';

export function BaseTable<T>({
  data,
  columns,
  actions,
  onRowClick,
  title,
  seeMoreLink,
  emptyMessage = 'Nenhum dado encontrado',
  emptyState,
  loading = false,
  onPaginationChange,
  pagination,
  keyExtractor,
  footer,
  mobileCard,
  paginationLabel,
  groupHeader,
  mobileGroupHeader = groupHeader,
  mobileFooter,
  rowClassName,
  onRowHighlight,
}: IBaseTableProps<T>) {
  const hasPagination = Boolean(pagination?.total);
  let emptyContent: React.ReactNode = (
    <EmptyState Icon={Table2Icon} title={emptyMessage} className="m-4" />
  );
  if (emptyState) emptyContent = emptyState;
  const highlightHandlers = (item: T) => {
    if (!onRowHighlight) return {};
    return {
      onMouseEnter: () => onRowHighlight(item),
      onMouseLeave: () => onRowHighlight(null),
      // Menu e diálogo abertos pela linha são portais: o foco neles borbulha até aqui.
      onFocus: (event: React.FocusEvent) => {
        if (event.currentTarget.contains(event.target)) onRowHighlight(item);
      },
      onBlur: (event: React.FocusEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onRowHighlight(null);
      },
    };
  };
  return (
    <>
      <div
        className={cn(
          'relative w-full self-start overflow-hidden rounded-2xl border p-0 text-foreground',
          hasPagination && 'mb-20 tablet:mb-24',
          !mobileCard && 'glass',
          // No celular cada item já é um cartão: o overflow e o raio do contêiner cortavam os cantos do primeiro e do último.
          mobileCard && 'md:glass max-md:overflow-visible max-md:rounded-none max-md:border-0'
        )}
      >
        {title && (
          <div className="flex items-center justify-between gap-2 px-5 py-3">
            <div className="flex items-center gap-2">
              <Table2Icon className="size-4" />
              <h1 className="text-base font-medium">{title}</h1>
            </div>
            {seeMoreLink && (
              <Link href={seeMoreLink} className="text-muted-foreground text-sm hover:underline">
                Ver todos
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center p-6 py-8 text-center">
            <Loader2 className="size-12 text-muted-foreground/50 mb-2 animate-spin" />
            <p className="text-muted-foreground text-sm">Carregando...</p>
          </div>
        ) : data.length === 0 ? (
          emptyContent
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{
                duration: 0.3,
                ease: [0.4, 0, 0.2, 1],
              }}
              className={cn('@container overflow-x-auto', mobileCard && 'max-md:overflow-visible')}
            >
              {mobileCard && (
                <ul className="space-y-2 md:hidden">
                  {data.map((item, index) => {
                    const header = mobileGroupHeader?.(item, data[index - 1]);
                    const rowKey = keyExtractor ? keyExtractor(item, index) : index;
                    return (
                      <Fragment key={rowKey}>
                        {header && <li className="px-1 pt-2">{header}</li>}
                        <li
                          className={cn(
                            'flex items-start gap-1 rounded-xl border border-border p-3',
                            rowClassName?.(item)
                          )}
                          {...highlightHandlers(item)}
                        >
                          <div className="min-w-0 flex-1">{mobileCard(item)}</div>
                          {actions && <RowActionsMenu>{actions(item)}</RowActionsMenu>}
                        </li>
                      </Fragment>
                    );
                  })}
                </ul>
              )}
              {mobileFooter && mobileFooter}
              <Table className={cn(mobileCard && 'hidden md:table')}>
                <TableHeader>
                  <TableRow>
                    {columns.map((column) => (
                      <TableHead
                        key={String(column.accessorKey)}
                        className={column.className}
                        aria-sort={column.sort && (column.sort.isActive ? 'descending' : 'none')}
                      >
                        {column.sort ? (
                          <button
                            type="button"
                            onClick={column.sort.onSort}
                            className={cn(
                              '-mx-1.5 inline-flex h-8 items-center gap-1 rounded-md px-1.5 transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                              column.sort.isActive && 'text-foreground'
                            )}
                          >
                            {column.header}
                            {column.sort.isActive ? (
                              <ArrowDown aria-hidden className="size-3.5" />
                            ) : (
                              <ChevronsUpDown aria-hidden className="size-3.5 opacity-60" />
                            )}
                          </button>
                        ) : (
                          column.header
                        )}
                      </TableHead>
                    ))}
                    {actions && (
                      <TableHead className="w-[84px] text-right">
                        <span className="sr-only">Ações</span>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence initial={false}>
                    {data.map((item: T, index: number) => {
                      const header = groupHeader?.(item, data[index - 1]);
                      const rowKey = keyExtractor ? keyExtractor(item, index) : index;
                      return (
                        <Fragment key={rowKey}>
                          {header && (
                            <TableRow className="hover:bg-transparent">
                              <TableCell
                                colSpan={columns.length + (actions ? 1 : 0)}
                                className="h-9 bg-muted/40 px-6 py-0"
                              >
                                {header}
                              </TableCell>
                            </TableRow>
                          )}
                          <motion.tr
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{
                              duration: 0.25,
                              delay:
                                Math.min(index, TABLE_ROW_STAGGER_MAX) * TABLE_ROW_STAGGER_STEP,
                              ease: [0.4, 0, 0.2, 1],
                            }}
                            onClick={() => onRowClick?.(item)}
                            className={cn(
                              onRowClick && 'cursor-pointer',
                              'group/row hover:bg-muted/50 transition-colors',
                              rowClassName?.(item)
                            )}
                            {...highlightHandlers(item)}
                          >
                            {columns.map((column) => (
                              <TableCell
                                key={String(column.accessorKey)}
                                className={column.className}
                              >
                                {column.cell
                                  ? column.cell(item[column.accessorKey], item)
                                  : (item[column.accessorKey] as React.ReactNode)}
                              </TableCell>
                            ))}
                            {actions && <TableCell className="w-14">{actions(item)}</TableCell>}
                          </motion.tr>
                        </Fragment>
                      );
                    })}
                  </AnimatePresence>
                </TableBody>
                {footer && (
                  <TableFooter>
                    <TableRow>
                      {columns.map((column) => (
                        <TableCell
                          key={String(column.accessorKey)}
                          className={cn('font-semibold', column.className)}
                        >
                          {footer[column.accessorKey]}
                        </TableCell>
                      ))}
                      {actions && <TableCell className="w-14" />}
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Fora do painel: o backdrop-filter prenderia a barra fixed dentro da tabela. */}
      {pagination && hasPagination && (
        <Pagination
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total || 0}
          itemLabel={paginationLabel}
          onPageChange={(value) => onPaginationChange?.(value as PaginationType)}
        />
      )}
    </>
  );
}
