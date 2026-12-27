import { useDeleteTransfersId, useGetTransfers } from '@/api/generated/hooks/transfers/transfers';
import { transferQueryKeys } from '@/api/transfer-query-keys';
import { BaseButton } from '@/components/clickable/base-button';
import { BlockError } from '@/components/states/block-error';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type { IFlowTransfersProps } from '@/types/routes-accounts.type';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  CAME_BACK_LABEL,
  NO_TRANSFERS_MESSAGE,
  REMOVE_TRANSFER_DESCRIPTION,
  REMOVE_TRANSFER_LABEL,
  TRANSFER_LIST_LABEL,
  TRANSFER_REMOVED_MESSAGE,
  TRANSFERS_ERROR_MESSAGE,
} from './accounts.constant';
import { PATH_SEPARATOR } from './money-flow.constant';
import { accountInfo } from './money-flow-parts.helpers';
import { dayMonth, transfersOf } from './money-flow-panel.helpers';

export const FlowTransfers = ({ flow, path, bothDirections, onRemoved }: IFlowTransfersProps) => {
  const queryClient = useQueryClient();
  const query = useGetTransfers({ periodId: flow.periodId });
  const remove = useDeleteTransfersId({
    mutation: {
      onSuccess: async (_, { id }) => {
        toast.success(TRANSFER_REMOVED_MESSAGE);
        const refreshed = transferQueryKeys().map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        );
        // Só depois de recarregar: a linha removida leva o foco junto quando sai.
        await Promise.all(refreshed);
        onRemoved(id);
      },
      onError: (error: unknown) => toastError(getErrorMessage(error as CustomAxiosError)),
    },
  });

  const unanswered = query.fetchStatus === 'paused' && query.isPending;
  const failed = query.isError || unanswered;
  const retry = () => query.refetch();
  if (!query.data) {
    if (failed) {
      return <BlockError message={TRANSFERS_ERROR_MESSAGE} onRetry={retry} className="py-0" />;
    }
    return <Skeleton className="h-24 w-full" />;
  }
  const rows = transfersOf(query.data.data, path, bothDirections);

  return (
    <div className="flex flex-col gap-2">
      {failed && <BlockError message={TRANSFERS_ERROR_MESSAGE} onRetry={retry} className="py-0" />}
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{NO_TRANSFERS_MESSAGE}</p>}
      <ul aria-label={TRANSFER_LIST_LABEL} className="max-h-80 divide-y overflow-y-auto">
        {rows.map((row) => (
          <li
            key={row.id}
            data-transfer-id={row.id}
            className="flex items-center gap-2 py-2 text-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium">
                {accountInfo(flow, row.fromAccountId).name}
                {PATH_SEPARATOR}
                {accountInfo(flow, row.toAccountId).name}
              </p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span className="tabular-nums">{dayMonth(row.date)}</span>
                {row.description && <span className="break-words">{row.description}</span>}
                {row.fromAccountId === path?.to && (
                  <Badge variant="secondary">{CAME_BACK_LABEL}</Badge>
                )}
              </p>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">
              {FN_UTILS_NUMBERS.formatCurrency(row.amount)}
            </span>
            <ConfirmActionForm
              isLoading={remove.isPending}
              onConfirm={() => remove.mutate({ id: row.id })}
              title={REMOVE_TRANSFER_LABEL}
              description={REMOVE_TRANSFER_DESCRIPTION}
              trigger={
                <BaseButton
                  variant="ghost"
                  className="size-11 shrink-0 p-0 md:size-9"
                  aria-label={REMOVE_TRANSFER_LABEL}
                >
                  <Trash2 className="size-4" />
                </BaseButton>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
