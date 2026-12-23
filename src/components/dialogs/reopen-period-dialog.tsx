'use client';

import { usePostUserFinancialPeriodsReopen } from '@/api/generated/hooks/user/user';
import { BaseButton } from '@/components/clickable/base-button';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { usePeriodChange } from '@/hooks/use-period-change';
import { getErrorMessage } from '@/lib/errors';
import type { CustomAxiosError } from '@/types/error.type';
import { Loader2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';

export const ReopenPeriodDialog = () => {
  const refreshPeriods = usePeriodChange();
  const reopen = usePostUserFinancialPeriodsReopen({
    mutation: {
      onSuccess: (response) => {
        toast.success('Fechamento desfeito');
        void refreshPeriods(response.data?.id);
      },
      onError: (error) => toastError(getErrorMessage(error as unknown as CustomAxiosError)),
    },
  });

  let triggerIcon = <Undo2 className="size-[18px] text-muted-foreground" aria-hidden />;
  if (reopen.isPending) {
    triggerIcon = (
      <Loader2 className="size-[18px] animate-spin text-muted-foreground" aria-hidden />
    );
  }

  return (
    <ConfirmActionForm
      title="Desfazer último fechamento"
      description="O período anterior volta a ficar aberto e os lançamentos voltam para ele."
      trigger={
        <BaseButton
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Desfazer último fechamento"
          title="Desfazer último fechamento"
          aria-busy={reopen.isPending}
          disabled={reopen.isPending}
        >
          {triggerIcon}
        </BaseButton>
      }
      variant="active"
      icon={<Undo2 className="size-4" />}
      onConfirm={() => reopen.mutate()}
    />
  );
};
