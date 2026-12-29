import { THEME_PREVIEW_BARS, THEME_PREVIEW_LAYERS } from '@/constants/theme.constant';
import { cn } from '@/lib/utils';
import type { IThemePreviewProps } from '@/types/components-elements.type';

const BLOCK_CLASS = 'rounded border border-[hsl(var(--border))] bg-[hsl(var(--card))]';

export const ThemePreview = ({ theme }: IThemePreviewProps) => (
  <span
    aria-hidden
    className="relative block h-14 overflow-hidden rounded-lg border border-border tablet:h-32"
  >
    {THEME_PREVIEW_LAYERS[theme].map((layer) => (
      <span
        key={layer.id}
        className={cn(
          'absolute inset-0 grid grid-cols-[22%_1fr] gap-1.5 bg-[hsl(var(--background))] pr-1.5',
          layer.className
        )}
      >
        <span className="border-r border-[hsl(var(--border))] bg-[hsl(var(--sidebar-background))]" />
        <span className="grid min-h-0 grid-rows-[5px_1fr_12px] gap-[3px] py-1 tablet:grid-rows-[9px_1fr_22px] tablet:gap-1 tablet:py-1.5">
          <span className="w-2/5 rounded bg-[hsl(var(--foreground))] opacity-75" />
          <span className={cn('flex min-h-0 items-end gap-1 px-1.5 py-1', BLOCK_CLASS)}>
            {THEME_PREVIEW_BARS.map((bar) => (
              <span key={bar.id} className={cn('flex-1 rounded-t-xs', bar.className)} />
            ))}
          </span>
          <span className={BLOCK_CLASS} />
        </span>
      </span>
    ))}
  </span>
);
