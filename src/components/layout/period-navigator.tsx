'use client';

import { IPeriodNavigatorProps } from '@/types/period.type';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { NAVIGATOR_ARROW_CLASS } from '@/constants/navigator.constant';
import { compareAsc } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shortPeriodLabel } from './period-navigator.helpers';

export const PeriodNavigator = ({
  periods,
  selectedPeriodId,
  onPeriodSelect,
  loading = false,
  disabled = false,
}: IPeriodNavigatorProps) => {
  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-9 rounded-md" />
        <Skeleton className="h-9 w-48 rounded-md" />
        <Skeleton className="h-9 w-9 rounded-md" />
      </div>
    );
  }

  if (!periods.length) {
    return (
      <div className="flex h-9 items-center rounded-md border border-dashed border-muted-foreground/30 bg-muted/30 px-3">
        <span className="text-xs text-muted-foreground">Nenhum período disponível</span>
      </div>
    );
  }

  const chronological = [...periods].sort((a, b) => compareAsc(a.startDate, b.startDate));

  const currentIndex = chronological.findIndex((p) => p.id === selectedPeriodId);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < chronological.length - 1;

  return (
    <div className="flex h-10 w-full items-center gap-1 rounded-[10px] border border-border bg-card px-1 md:h-10">
      <Button
        variant="ghost"
        size="icon"
        className={NAVIGATOR_ARROW_CLASS}
        disabled={disabled || !canGoPrev}
        onClick={() => onPeriodSelect(chronological[currentIndex - 1].id)}
        aria-label="Período anterior"
      >
        <ChevronLeft className="size-[18px] text-muted-foreground" />
      </Button>

      <Select value={selectedPeriodId} onValueChange={onPeriodSelect} disabled={disabled}>
        <SelectTrigger className="h-8 w-full justify-center gap-3 border-0 bg-transparent px-2 text-sm font-medium shadow-none focus:ring-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {periods.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              <div className="flex items-center gap-2">
                <span className="md:hidden">{shortPeriodLabel(p.label)}</span>
                <span className="hidden md:inline">{p.label}</span>
                {p.isCurrent && (
                  <Badge className="h-6 border-transparent bg-highlight px-2.5 text-xs text-primary-strong hover:bg-highlight">
                    Atual
                  </Badge>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="ghost"
        size="icon"
        className={NAVIGATOR_ARROW_CLASS}
        disabled={disabled || !canGoNext}
        onClick={() => onPeriodSelect(chronological[currentIndex + 1].id)}
        aria-label="Próximo período"
      >
        <ChevronRight className="size-[18px] text-muted-foreground" />
      </Button>
    </div>
  );
};
