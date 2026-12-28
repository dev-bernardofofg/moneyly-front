import type { IPanelRowButtonProps } from '@/types/routes-insights.type';
import { PanelDot } from './panel-dot';

export const PanelRowButton = ({
  rowId,
  name,
  color,
  dashed,
  onSelect,
  children,
}: IPanelRowButtonProps) => (
  <button
    type="button"
    data-category-row={rowId}
    onClick={() => onSelect(rowId)}
    className="hover:bg-muted focus-visible:outline-ring flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-left text-sm focus-visible:outline-2 md:min-h-9"
  >
    <PanelDot color={color} dashed={dashed} />
    <span className="min-w-0 flex-1 truncate">{name}</span> {children}
  </button>
);
