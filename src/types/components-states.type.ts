import type { LucideIcon } from 'lucide-react';

export interface IEmptyStateProps {
  Icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

export interface IBlockErrorProps {
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}
