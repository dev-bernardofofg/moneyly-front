export type PaginationItem = number | 'ellipsis';

export interface IPaginationProps {
  page: number;
  limit: number;
  total: number;
  itemLabel?: string;
  limitOptions?: number[];
  onPageChange?: (pagination: { page: number; limit: number }) => void;
  onLimitChange?: (limit: number) => void;
}
