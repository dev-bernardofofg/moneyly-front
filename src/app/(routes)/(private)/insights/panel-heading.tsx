import { Button } from '@/components/ui/button';
import type { IPanelHeadingProps } from '@/types/routes-insights.type';
import { ChevronLeft } from 'lucide-react';
import { BACK_LABEL } from './insights.constant';
import { PanelDot } from './panel-dot';

export const PanelHeading = ({ title, color, dashed, onBack }: IPanelHeadingProps) => (
  <div className="flex min-w-0 items-center gap-2">
    <Button
      data-panel-back
      variant="secondary"
      size="icon"
      className="size-11 shrink-0 md:size-9"
      aria-label={BACK_LABEL}
      onClick={onBack}
    >
      <ChevronLeft aria-hidden />
    </Button>
    <PanelDot color={color} dashed={dashed} />
    <h2 className="min-w-0 text-[15px] leading-tight font-semibold break-words">{title}</h2>
  </div>
);
