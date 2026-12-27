import type { IFlowCrumbNameProps } from '@/types/routes-accounts.type';
import { REMOVED_SUFFIX } from './money-flow.constant';
import { splitRemoved } from './money-flow-parts.helpers';

export const FlowCrumbName = ({ title }: IFlowCrumbNameProps) => {
  const { base, isRemoved } = splitRemoved(title);

  return (
    // No celular "(removida)" vai para baixo do nome: ao lado, não sobraria largura para ele.
    <span className="flex min-w-0 max-sm:flex-col max-sm:leading-tight">
      <span className="truncate">{base}</span>
      {isRemoved && (
        <span className="shrink-0 whitespace-pre max-sm:whitespace-normal max-sm:text-xs max-sm:font-normal max-sm:text-muted-foreground">
          {' '}
          {REMOVED_SUFFIX}
        </span>
      )}
    </span>
  );
};
