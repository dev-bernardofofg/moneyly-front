'use client';

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { Check } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { ThemePreview } from '@/components/elements/theme-preview';
import { THEME_OPTIONS } from '@/constants/theme.constant';
import { isClient, isServer, subscribeNothing } from '@/lib/hydration';
import { cn } from '@/lib/utils';
import type { IThemeRadioGroupProps } from '@/types/components-elements.type';

export const ThemeRadioGroup = ({ labelledBy, variant }: IThemeRadioGroupProps) => {
  const { theme, setTheme } = useTheme();
  // O servidor não conhece o tema guardado: marcar antes de montar quebra a hidratação.
  const mounted = useSyncExternalStore(subscribeNothing, isClient, isServer);
  const isPreview = variant === 'preview';

  let selected = '';
  if (mounted && theme) selected = theme;

  return (
    <RadioGroupPrimitive.Root
      aria-labelledby={labelledBy}
      value={selected}
      onValueChange={setTheme}
      className={cn(
        isPreview
          ? 'grid grid-cols-3 gap-2 tablet:gap-2.5'
          : 'flex rounded-xl border border-border bg-background p-[3px]'
      )}
    >
      {THEME_OPTIONS.map(({ value, label, fullLabel, Icon }) => (
        <RadioGroupPrimitive.Item
          key={value}
          value={value}
          className={cn(
            'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
            isPreview
              ? 'relative flex min-w-0 flex-col rounded-xl border border-border px-[5px] pb-1.5 pt-[5px] text-left transition-[border-color,translate] hover:-translate-y-0.5 hover:border-input focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=checked]:border-primary-strong data-[state=checked]:inset-ring data-[state=checked]:inset-ring-primary-strong motion-reduce:transition-none motion-reduce:hover:translate-y-0'
              : 'h-8 rounded-[9px] px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=checked]:bg-muted data-[state=checked]:font-semibold data-[state=checked]:text-foreground motion-reduce:transition-none'
          )}
        >
          {isPreview ? (
            <>
              <ThemePreview theme={value} />
              <span className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold max-[359px]:text-xs tablet:px-0.5 tablet:text-sm">
                <Icon className="hidden size-4 shrink-0 tablet:block" aria-hidden />
                <span className="truncate">{fullLabel}</span>
                {/* No celular o nome ocupa a linha toda: o visto vai para o canto da miniatura. */}
                <RadioGroupPrimitive.Indicator className="absolute right-2 top-2 rounded-full bg-background p-0.5 text-primary-strong tablet:static tablet:ml-auto tablet:bg-transparent tablet:p-0">
                  <Check className="size-3 tablet:size-4" aria-hidden />
                </RadioGroupPrimitive.Indicator>
              </span>
            </>
          ) : (
            label
          )}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
};
