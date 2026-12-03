import type { ComponentProps } from 'react';
import type { Button } from '@/components/ui/button';

export interface BaseButtonProps extends ComponentProps<typeof Button> {
  isLoading?: boolean;
  loadingText?: string;
  clickAction?: 'default' | 'sign-out' | 'create';
}

export interface GoogleAuthButtonProps {
  onSuccess: (idToken: string) => void;
  isLoading?: boolean;
  label?: string;
}
