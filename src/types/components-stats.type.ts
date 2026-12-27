import type { LucideIcon } from 'lucide-react';

export interface IBaseStatsProps {
  name: string;
  value: number | string;
  Icon: LucideIcon;
  description?: string | React.ReactNode;
  isMonetary?: boolean;
  variant?: 'default' | 'secondary' | 'destructive' | 'neutral' | 'highlight';
  loading?: boolean;
  // Consulta falhou: mostra "—" em vez de um zero que parece dado.
  unavailable?: boolean;
  children?: React.ReactNode;
  onClick?: () => void;
  clickable?: boolean;
}
