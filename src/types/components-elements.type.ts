export type LogoVariant = 'solid' | 'reverse';

export type LogoLockup = 'horizontal' | 'stacked' | 'mark';

export interface LogoProps {
  className?: string;
  fullName?: boolean;
  href?: boolean;
  animate?: boolean;
  size?: number;
  variant?: LogoVariant;
  lockup?: LogoLockup;
}

export interface MarkProps {
  size: number;
  variant: LogoVariant;
  animate: boolean;
}

export interface DescriptionPopoverProps {
  text: string;
}
