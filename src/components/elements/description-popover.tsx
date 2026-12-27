import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { IDescriptionPopoverProps } from '@/types/components-elements.type';
import { Info } from 'lucide-react';

// Popover e não Tooltip: o Radix Tooltip não abre no toque, e aqui o texto é informação, não rótulo.
export const DescriptionPopover = ({ text }: IDescriptionPopoverProps) => (
  <Popover>
    <PopoverTrigger
      aria-label="Ver descrição"
      className="inline-flex size-6 items-center justify-center"
    >
      <Info className="size-4" />
    </PopoverTrigger>
    <PopoverContent className="w-auto max-w-72 break-words p-3 text-sm">{text}</PopoverContent>
  </Popover>
);
