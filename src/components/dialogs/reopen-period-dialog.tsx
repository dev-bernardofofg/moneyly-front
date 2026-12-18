'use client';

import { usePostUserFinancialPeriodsReopen } from '@/api/generated/hooks/user/user';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { usePeriodChange } from '@/hooks/use-period-change';
import { getErrorMessage } from '@/lib/errors';
import type { ReopenPeriodDialogProps } from '@/types/components-dialogs.type';
import type { CustomAxiosError } from '@/types/error.type';
import { Undo2 } from 'lucide-react';
import { toast } from 'sonner';

export const ReopenPeriodDialog = ({ trigger }: ReopenPeriodDialogProps) => {
  const refreshPeriods = usePeriodChange();
  const reopen = usePostUserFinancialPeriodsReopen({
    mutation: {
      onSuccess: (response) => {
        toast.success('Fechamento desfeito');
        void refreshPeriods(response.data?.id);
      },
      onError: (error) => toast.error(getErrorMessage(error as unknown as CustomAxiosError)),
    },
  });

  return (
    <ConfirmActionForm
      title="Desfazer último fechamento"
      description="O período anterior volta a ficar aberto e os lançamentos voltam para ele."
      trigger={trigger}
      variant="active"
      icon={<Undo2 className="size-4" />}
      onConfirm={() => reopen.mutate()}
    />
  );
};
