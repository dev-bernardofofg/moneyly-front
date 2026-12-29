import { cn } from '@/lib/utils';
import type { IShortcutBlockProps } from '@/types/routes-profile.type';
import { SHORTCUT_BLOCK_TONES } from './profile.constant';

export const ShortcutBlock = ({ tone, weight = 1, className, children }: IShortcutBlockProps) => (
  <div
    style={{ flexGrow: weight }}
    className={cn(
      'flex min-w-min basis-0 flex-col justify-end overflow-hidden whitespace-nowrap rounded-[10px] px-1.5 py-1 text-xs leading-tight tablet:px-2 tablet:py-1.5',
      SHORTCUT_BLOCK_TONES[tone],
      className
    )}
  >
    {children}
  </div>
);
