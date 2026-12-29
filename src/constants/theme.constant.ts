import type {
  IThemePreviewBar,
  IThemePreviewLayer,
  ThemeChoice,
} from '@/types/components-elements.type';
import { Monitor, Moon, Sun } from 'lucide-react';

export const THEME_OPTIONS = [
  { value: 'light', label: 'Claro', fullLabel: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Escuro', fullLabel: 'Escuro', Icon: Moon },
  { value: 'system', label: 'Auto', fullLabel: 'Automático', Icon: Monitor },
] as const;

// A classe da camada redefine os tokens: a miniatura não segue o tema da página.
export const THEME_PREVIEW_LAYERS: Record<ThemeChoice, IThemePreviewLayer[]> = {
  light: [{ id: 'light', className: 'theme-light' }],
  dark: [{ id: 'dark', className: 'dark' }],
  system: [
    { id: 'light', className: 'theme-light' },
    { id: 'dark', className: 'dark [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]' },
  ],
};

export const THEME_PREVIEW_BLOCK_CLASS =
  'rounded border border-[hsl(var(--border))] bg-[hsl(var(--card))]';

export const THEME_PREVIEW_BARS: IThemePreviewBar[] = [
  { id: 'first', className: 'h-[45%] bg-[hsl(var(--muted-foreground))] opacity-45' },
  { id: 'second', className: 'h-[70%] bg-[hsl(var(--muted-foreground))] opacity-45' },
  { id: 'third', className: 'h-[55%] bg-[hsl(var(--muted-foreground))] opacity-45' },
  { id: 'fourth', className: 'h-[90%] bg-[hsl(var(--primary))]' },
  { id: 'fifth', className: 'h-[35%] bg-[hsl(var(--muted-foreground))] opacity-45' },
];
