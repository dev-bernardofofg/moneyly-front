import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { IDescriptionPopoverProps } from '@/types/components-elements.type';
import { Info } from 'lucide-react';

// Popover e não Tooltip: o Radix Tooltip não abre no toque, e aqui o texto é informação, não rótulo.
export const DescriptionPopover = ({ text, statementTitle }: IDescriptionPopoverProps) => (
  <Popover>
    <PopoverTrigger
      aria-label={statementTitle ? 'Ver detalhes' : 'Ver descrição'}
      className="inline-flex size-6 shrink-0 items-center justify-center"
    >
      <Info className="size-4" />
    </PopoverTrigger>
    <PopoverContent className="w-auto max-w-72 space-y-2 break-words p-3 text-sm">
      {text && <p>{text}</p>}
      {statementTitle && (
        <div>
          <p className="text-xs text-muted-foreground">No extrato</p>
          <p>{statementTitle}</p>
        </div>
      )}
    </PopoverContent>
  </Popover>
);
