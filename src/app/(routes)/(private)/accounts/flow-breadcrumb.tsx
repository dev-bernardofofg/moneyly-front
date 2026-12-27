import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { useAccounts } from '@/hooks/use-accounts';
import type { IFlowBreadcrumbProps } from '@/types/routes-accounts.type';
import { ChevronLeft } from 'lucide-react';
import { Fragment } from 'react';
import {
  FLOW_BACK_LABEL,
  FLOW_ROOT_CRUMB,
  FLOW_TITLE,
  FLOW_TRAIL_LABEL,
} from './accounts.constant';
import { ALL_LEVEL } from './money-flow.constant';
import { levelTitle } from './money-flow-panel.helpers';
import { levelToParam } from './money-flow-trail.helpers';

export const FlowBreadcrumb = ({
  flow,
  level,
  trail,
  backRef,
  onOpen,
  onBack,
}: IFlowBreadcrumbProps) => {
  const { accounts } = useAccounts();
  if (level.kind === 'all') {
    return (
      <h2 className="flex min-h-11 items-center md:min-h-9 text-[17px] font-semibold">
        {FLOW_TITLE}
      </h2>
    );
  }
  const current = levelToParam(level);
  const between = trail.filter((step) => step.kind !== 'all' && levelToParam(step) !== current);
  const crumbs = [ALL_LEVEL, ...between];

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
        <BreadcrumbList className="gap-1 sm:gap-1">
          {crumbs.map((step) => (
            <Fragment key={String(levelToParam(step))}>
              <BreadcrumbItem>
                <button
                  type="button"
                  className="min-h-11 min-w-11 cursor-pointer md:min-h-9 md:min-w-0 rounded-md px-1.5 transition-colors hover:text-foreground"
                  onClick={() => onOpen(step)}
                >
                  {step.kind === 'all' ? FLOW_ROOT_CRUMB : levelTitle(flow, step, accounts)}
                </button>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </Fragment>
          ))}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="block truncate px-1.5 font-semibold leading-11 md:leading-9">
              {levelTitle(flow, level, accounts)}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
};
