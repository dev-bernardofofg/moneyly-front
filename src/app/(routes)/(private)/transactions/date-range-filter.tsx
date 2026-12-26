'use client';

import { BaseButton } from '@/components/clickable/base-button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import type { IDateRangeFilterProps } from '@/types/routes-transactions.type';
import { CalendarIcon, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { ptBR } from 'react-day-picker/locale';
import {
  dateRangeLabel,
  firstVisibleMonth,
  toCalendarRange,
  toDateRange,
} from './date-range-filter.helpers';
import { DATE_RANGE_PLACEHOLDER, PICK_END_LABEL, PICK_START_LABEL } from './transaction.constant';

export const DateRangeFilter = ({ value, onChange, className }: IDateRangeFilterProps) => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const instructionId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>(undefined);

  let months = 2;
  if (isMobile || isTablet) months = 1;

  let label = DATE_RANGE_PLACEHOLDER;
  let name = DATE_RANGE_PLACEHOLDER;
  if (value) {
    label = dateRangeLabel(value);
    name = `Filtrar por datas: ${label}`;
  }

  let instruction = PICK_START_LABEL;
  if (draft?.from && !draft.to) instruction = PICK_END_LABEL;

  const handleOpenChange = (next: boolean) => {
    if (next) setDraft(toCalendarRange(value));
    setOpen(next);
  };

  const handleSelect = (next: DateRange) => {
    setDraft(next);
    const range = toDateRange(next);
    if (!range) return;
    onChange(range);
    setOpen(false);
  };

  const handleClear = () => {
    onChange(undefined);
    // O "x" some ao limpar; sem isto o foco do teclado volta ao início da página.
    triggerRef.current?.focus();
  };

  const trigger = (
    <BaseButton
      ref={triggerRef}
      type="button"
      variant="outline"
      aria-label={name}
      className="min-w-0 flex-1 justify-start tablet:flex-none"
    >
      <CalendarIcon className="size-4" aria-hidden />
      <span className="truncate tabular-nums">{label}</span>
    </BaseButton>
  );

  const calendar = (
    <Calendar
      mode="range"
      // Juntos, fazem todo primeiro clique começar um intervalo novo, sem data final.
      required
      resetOnSelect
      selected={draft}
      onSelect={handleSelect}
      numberOfMonths={months}
      defaultMonth={firstVisibleMonth(months, value)}
      showOutsideDays={false}
      locale={ptBR}
      className="mx-auto bg-transparent [--cell-size:min(2.5rem,calc((100vw-3.5rem)/7))] md:[--cell-size:2rem]"
    />
  );

  return (
    <div className={cn('flex min-w-0 items-center gap-1', className)}>
      {isMobile ? (
        <Sheet open={open} onOpenChange={handleOpenChange}>
          <SheetTrigger asChild>{trigger}</SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto px-3 py-4">
            <SheetHeader className="px-3 text-left">
              <SheetTitle>{DATE_RANGE_PLACEHOLDER}</SheetTitle>
              <SheetDescription aria-live="polite">{instruction}</SheetDescription>
            </SheetHeader>
            {calendar}
          </SheetContent>
        </Sheet>
      ) : (
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent
            align="start"
            collisionPadding={8}
            aria-label={DATE_RANGE_PLACEHOLDER}
            aria-describedby={instructionId}
            className="max-h-(--radix-popover-content-available-height) w-auto overflow-y-auto p-0"
          >
            <p
              id={instructionId}
              aria-live="polite"
              className="px-3 pt-3 text-sm text-muted-foreground"
            >
              {instruction}
            </p>
            {calendar}
          </PopoverContent>
        </Popover>
      )}
      {value && (
        <BaseButton
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Limpar datas"
          onClick={handleClear}
        >
          <X className="size-[18px] text-muted-foreground" aria-hidden />
        </BaseButton>
      )}
    </div>
  );
};
