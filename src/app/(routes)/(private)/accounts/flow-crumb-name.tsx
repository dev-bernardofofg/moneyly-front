import type { IFlowCrumbNameProps } from '@/types/routes-accounts.type';
import { REMOVED_SUFFIX } from './money-flow.constant';
import { splitRemoved } from './money-flow-parts.helpers';

export const FlowCrumbName = ({ title }: IFlowCrumbNameProps) => {
  const { base, isRemoved } = splitRemoved(title);

  return (
    <span className="flex min-w-0">
      <span className="truncate">{base}</span>
      {isRemoved && <span className="shrink-0 whitespace-pre"> {REMOVED_SUFFIX}</span>}
    </span>
  );
};
