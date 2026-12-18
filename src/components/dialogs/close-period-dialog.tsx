import { BaseDialog } from '@/components/portals/base-dialog';
import { ClosePeriodForm } from '@/forms/close-period.form';
import type { ClosePeriodDialogProps } from '@/types/components-dialogs.type';

export const ClosePeriodDialog = ({ period, trigger }: ClosePeriodDialogProps) => (
  <BaseDialog
    title="Fechar período"
    description="Informe o último dia deste período e quando o próximo deve terminar."
    trigger={trigger}
  >
    <ClosePeriodForm startDate={period.startDate} />
  </BaseDialog>
);
