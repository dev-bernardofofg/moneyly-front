export type LogoVariant = 'solid' | 'reverse';

export type LogoLockup = 'horizontal' | 'stacked' | 'mark';

export interface ILogoProps {
  className?: string;
  fullName?: boolean;
  href?: boolean;
  animate?: boolean;
  size?: number;
  variant?: LogoVariant;
  lockup?: LogoLockup;
}

export interface IMarkProps {
  size: number;
  variant: LogoVariant;
  animate: boolean;
}

export interface IDescriptionPopoverProps {
  text: string;
}
