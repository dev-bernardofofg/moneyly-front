import type { GoogleLoginProps } from '@react-oauth/google';
import type { ComponentProps } from 'react';
import type { Button } from '@/components/ui/button';
import type { LucideIcon } from 'lucide-react';

export interface BaseButtonProps extends ComponentProps<typeof Button> {
  isLoading?: boolean;
  loadingText?: string;
  clickAction?: 'default' | 'sign-out' | 'create';
}

export interface GoogleAuthButtonProps {
  onSuccess: (idToken: string) => void;
  isLoading?: boolean;
  text?: GoogleLoginProps['text'];
}

export type RowActionsLayout = 'icons' | 'list';

export interface RowActionButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'children' | 'variant' | 'size'
> {
  icon: LucideIcon;
  label: string;
  destructive?: boolean;
  accessibleName?: string;
}

export interface StatusSwitchProps {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onToggle: () => void;
}
