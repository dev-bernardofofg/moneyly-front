'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { categoryStyle } from '@/lib/category-style';
import { cn } from '@/lib/utils';
import type { ICategoryMenuProps } from '@/types/components-forms.type';
import { ChevronDown, Loader2 } from 'lucide-react';
import { useState } from 'react';

export const CategoryMenu = ({
  label,
  name,
  value,
  categories,
  isUnset = false,
  busy = false,
  disabled = false,
  className,
  triggerRef,
  children,
  onChoose,
}: ICategoryMenuProps) => {
  const [open, setOpen] = useState(false);
  const { Icon, color } = categoryStyle(name);

  return (
    <DropdownMenu open={open} onOpenChange={(next) => setOpen(next && !busy)}>
      <DropdownMenuTrigger
        ref={triggerRef}
        disabled={disabled}
        aria-label={`${label}: ${name}`}
        aria-busy={busy}
        className={cn(
          'group/category flex h-8 w-40 items-center gap-2 rounded-lg bg-(--category)/12 px-2.5 text-[13px] font-medium text-foreground transition-shadow hover:ring-1 hover:ring-input focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-busy:opacity-70',
          className
        )}
        style={{ '--category': color } as React.CSSProperties}
      >
        {!isUnset && <Icon aria-hidden className="size-3.5 shrink-0 text-(--category)" />}
        <span className="truncate">{name}</span>
        {busy ? (
          <Loader2 aria-hidden className="ml-auto size-3.5 shrink-0 animate-spin" />
        ) : (
          <ChevronDown
            aria-hidden
            className="ml-auto size-3.5 shrink-0 text-muted-foreground group-hover/category:text-foreground"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 w-52">
        <DropdownMenuRadioGroup value={value} onValueChange={onChoose}>
          {categories.map((category) => {
            const style = categoryStyle(category.name);
            return (
              <DropdownMenuRadioItem key={category.id} value={category.id}>
                <style.Icon aria-hidden style={{ color: style.color }} />
                <span className={cn('truncate', category.id === value && 'font-semibold')}>
                  {category.name}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
