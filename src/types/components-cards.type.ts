import type React from 'react';
import type { Account } from '@/api/generated/types/Account';
import type { ForecastResponse } from '@/api/generated/types/ForecastResponse';
import type { LucideIcon } from 'lucide-react';

export interface BaseCardProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
  contentClassName?: string;
  footer?: React.ReactNode;
  headerAction?: React.ReactNode;
}

export interface FreeBalanceSectionProps {
  forecast?: ForecastResponse;
  accounts?: Account[];
  accountsLoading?: boolean;
  accountsError?: boolean;
  today: Date;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
  // Sem frescor nem ações: usado onde só o valor importa (onboarding).
  compact?: boolean;
}

export interface SectionProps {
  Icon?: LucideIcon;
  title: string;
  children: React.ReactNode;
  className?: string;
  classNameHeader?: string;
  classNameContent?: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  action?: React.ReactNode;
}
