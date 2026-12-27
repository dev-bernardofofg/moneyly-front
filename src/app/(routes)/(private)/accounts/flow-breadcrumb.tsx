import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { IFlowBreadcrumbProps } from '@/types/routes-accounts.type';
import { ChevronLeft, MoreHorizontal } from 'lucide-react';
import { Fragment } from 'react';
import {
  CRUMB_CLASS,
  FLOW_BACK_LABEL,
  FLOW_ROOT_CRUMB,
  FLOW_TITLE,
  FLOW_TRAIL_LABEL,
} from './accounts.constant';
import { FlowCrumbName } from './flow-crumb-name';
import { ALL_LEVEL } from './money-flow.constant';
import { levelTitle } from './money-flow-panel.helpers';
import { levelToParam } from './money-flow-trail.helpers';

export const FlowBreadcrumb = ({
  flow,
  level,
  trail,
  accounts,
  backRef,
  onOpen,
  onBack,
}: IFlowBreadcrumbProps) => {
  if (level.kind === 'all') {
    return (
      <h2 className="flex min-h-11 items-center md:min-h-9 text-[17px] font-semibold">
        {FLOW_TITLE}
      </h2>
    );
  }
  const current = levelToParam(level);
  const between = trail.filter((step) => step.kind !== 'all' && levelToParam(step) !== current);

  return (
    <div className="flex min-h-11 min-w-0 md:min-h-9 items-center gap-2">
      <Button
        ref={backRef}
        variant="secondary"
        size="icon"
        className="size-11 shrink-0 md:size-9"
        aria-label={FLOW_BACK_LABEL}
        onClick={onBack}
      >
        <ChevronLeft aria-hidden />
      </Button>
      <Breadcrumb aria-label={FLOW_TRAIL_LABEL} className="min-w-0">
        {/* Uma linha só, e quem encolhe são os nomes. No celular os níveis do meio dão lugar a "…". */}
        <BreadcrumbList className="flex-nowrap gap-1 sm:gap-1">
          <BreadcrumbItem className="shrink-0">
            <button type="button" className={CRUMB_CLASS} onClick={() => onOpen(ALL_LEVEL)}>
              {FLOW_ROOT_CRUMB}
            </button>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="shrink-0" />
          {between.length > 0 && (
            <>
              <BreadcrumbItem aria-hidden className="shrink-0 sm:hidden">
                <MoreHorizontal className="size-4" />
              </BreadcrumbItem>
              <BreadcrumbSeparator className="shrink-0 sm:hidden" />
            </>
          )}
          {between.map((step) => (
            <Fragment key={levelToParam(step)}>
              <BreadcrumbItem className="min-w-0 max-sm:hidden">
                <button
                  type="button"
                  className={cn(CRUMB_CLASS, 'max-w-full')}
                  onClick={() => onOpen(step)}
                >
                  <FlowCrumbName title={levelTitle(flow, step, accounts)} />
                </button>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="shrink-0 max-sm:hidden" />
            </Fragment>
          ))}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="min-w-0 px-1.5 font-semibold leading-11 md:leading-9">
              <FlowCrumbName title={levelTitle(flow, level, accounts)} />
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
};
