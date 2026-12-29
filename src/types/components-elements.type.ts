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
  text?: string | null;
  // Título como veio no extrato, quando a tela mostra outro.
  statementTitle?: string;
}

export interface IManifestIcon {
  src: string;
  purpose?: string;
}

export interface IWebManifest {
  id?: string;
  scope?: string;
  start_url: string;
  orientation?: string;
  icons: IManifestIcon[];
}

export type ThemeChoice = 'light' | 'dark' | 'system';

export interface IThemeRadioGroupProps {
  labelledBy: string;
  variant: 'segmented' | 'preview';
}

export interface IThemePreviewProps {
  theme: ThemeChoice;
}

export interface IThemePreviewLayer {
  id: string;
  className: string;
}

export interface IThemePreviewBar {
  id: string;
  className: string;
}
