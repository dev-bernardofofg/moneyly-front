import type { PaginationType } from '@/types/pagination.type';

export type Row = { name: string; hours: string; amount: string };

export interface IColumn<T> {
  header: string;
  accessorKey: keyof T;
  className?: string;
  cell?: (value: T[keyof T], item: T) => React.ReactNode;
}

export interface IBaseTableProps<T> {
  data: T[];
  columns: IColumn<T>[];
  actions?: (item: T) => React.ReactNode;
  onRowClick?: (item: T) => void;
  title?: string;
  seeMoreLink?: string;
  emptyMessage?: string;
  emptyState?: React.ReactNode;
  loading?: boolean;
  onPaginationChange?: (value: PaginationType) => void;
  pagination?: PaginationType;
  paginationLabel?: string;
  keyExtractor?: (item: T, index: number) => string | number;
  /** Linha de totais alinhada às colunas (chave = accessorKey). */
  footer?: Partial<Record<keyof T, React.ReactNode>>;
  /** Abaixo de md, troca a tabela por uma lista de cards (as ações vão junto). */
  mobileCard?: (item: T) => React.ReactNode;
  /** Linha de totais da lista de cards (a tabela usa footer). */
  mobileFooter?: React.ReactNode;
  /** Cabeçalho de grupo antes da linha; devolva null para não abrir grupo novo. */
  groupHeader?: (item: T, previous?: T) => React.ReactNode;
}

export interface IBaseTableOptions {
  tableOptions: {
    pagination: PaginationType;
  };
  onPaginationChange?: (value: PaginationType) => void;
}

export interface IRowActionsMenuProps {
  children: React.ReactNode;
  title?: string;
  triggerClassName?: string;
}
