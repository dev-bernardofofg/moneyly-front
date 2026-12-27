import { useIsMobile } from '@/hooks/use-mobile';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IFlowPathsProps } from '@/types/routes-accounts.type';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { morePathsLabel, PATHS_SHOWN, PATHS_SHOWN_PHONE, PATHS_TITLE } from './accounts.constant';
import { FLOW_TONE_COLOR, PATH_SEPARATOR } from './money-flow.constant';

export const FlowPaths = ({ graph, onSelect }: IFlowPathsProps) => {
  const [expanded, setExpanded] = useState(false);
  const firstExtraRef = useRef<HTMLButtonElement>(null);
  const isMobile = useIsMobile();
  let limit = PATHS_SHOWN;
  if (isMobile) limit = PATHS_SHOWN_PHONE;
  const shown = expanded ? graph.links : graph.links.slice(0, limit);
  const hidden = graph.links.length - shown.length;
  const nodeOf = (id: string) => graph.nodes.find((node) => node.id === id)!;

  // O botão "Mais" sai da tela: sem isto o foco cairia no body e o Esc parava.
  useEffect(() => {
    if (expanded) firstExtraRef.current?.focus();
  }, [expanded]);

  return (
    <div>
      <h3 className="text-[13px] font-medium text-muted-foreground">{PATHS_TITLE}</h3>
      <ul aria-label={PATHS_TITLE} className="lg:max-h-72 lg:overflow-y-auto">
        {shown.map((link, index) => (
          <li key={link.id}>
            <button
              type="button"
              ref={index === limit ? firstExtraRef : undefined}
              className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-sm transition-colors hover:bg-muted md:min-h-9"
              onClick={() => onSelect(link.id)}
            >
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: FLOW_TONE_COLOR[nodeOf(link.to).tone] }}
              />
              <span className="min-w-0 flex-1 break-words">
                {nodeOf(link.from).plainName}
                {PATH_SEPARATOR}
                {nodeOf(link.to).plainName}
              </span>{' '}
              <span className="shrink-0 font-semibold tabular-nums">
                {FN_UTILS_NUMBERS.formatCurrency(link.amount)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          className="flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-sm font-medium text-primary-strong md:min-h-9"
          onClick={() => setExpanded(true)}
        >
          {morePathsLabel(hidden)}
          <ChevronDown className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
};
