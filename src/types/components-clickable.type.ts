import type { ComponentProps, ReactNode } from 'react';
import type { Button } from '@/components/ui/button';
import type { LucideIcon } from 'lucide-react';

export interface IBaseButtonProps extends ComponentProps<typeof Button> {
  isLoading?: boolean;
  loadingText?: ReactNode;
  clickAction?: 'default' | 'sign-out' | 'create';
}

export interface IGoogleAuthButtonProps {
  onSuccess: (idToken: string) => void;
  isLoading?: boolean;
}

export type RowActionsLayout = 'icons' | 'list';

export interface IRowActionButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'children' | 'variant' | 'size'
> {
  icon: LucideIcon;
  label: string;
  destructive?: boolean;
  accessibleName?: string;
}

export interface IStatusSwitchProps {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onToggle: () => void;
}
