import { BaseDialog } from '@/components/portals/base-dialog';
import { AdjustPeriodForm } from '@/forms/adjust-period.form';
import type { AdjustPeriodDialogProps } from '@/types/components-dialogs.type';

export const AdjustPeriodDialog = ({ period, expectedEnd, trigger }: AdjustPeriodDialogProps) => (
  <BaseDialog
    title="Ajustar data prevista"
    description="Muda o fim previsto do período atual, sem fechá-lo."
    trigger={trigger}
  >
    <AdjustPeriodForm startDate={period.startDate} expectedEnd={expectedEnd} />
  </BaseDialog>
);
