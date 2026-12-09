import type { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  Icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

export interface BlockErrorProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}
