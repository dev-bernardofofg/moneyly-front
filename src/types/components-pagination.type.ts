export interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange?: (pagination: { page: number; limit: number }) => void;
}
