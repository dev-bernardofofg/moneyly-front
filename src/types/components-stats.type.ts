import type { LucideIcon } from 'lucide-react';

export interface BaseStatsProps {
  name: string;
  value: number | string;
  Icon: LucideIcon;
  description?: string | React.ReactNode;
  isMonetary?: boolean;
  variant?: 'default' | 'secondary' | 'destructive' | 'neutral' | 'highlight';
  loading?: boolean;
  children?: React.ReactNode;
  onClick?: () => void;
  clickable?: boolean;
}
