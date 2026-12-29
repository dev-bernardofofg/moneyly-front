import { RowActionButton } from '@/components/clickable/row-action-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { FN_UTILS_DATE } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { IShiftActionsProps } from '@/types/routes-overtime.type';
import { PencilIcon, Trash2 } from 'lucide-react';
import { SHORT_DATE_PATTERN, TIME_PATTERN } from './overtime.constant';

export const ShiftActions = ({
  record,
  companyName,
  className,
  onEdit,
  onRemove,
}: IShiftActionsProps) => {
  const date = FN_UTILS_DATE.formatInBusinessTZ(record.startTime, SHORT_DATE_PATTERN);
  const time = FN_UTILS_DATE.formatInBusinessTZ(record.startTime, TIME_PATTERN);
  const shiftName = `plantão de ${date}, ${time}, ${companyName}`;

  return (
    <div data-shift={record.id} className={cn('flex items-center', className)}>
      <BaseDialog
        title="Editar hora extra"
        description="Editar registro de hora extra"
        onOpenChange={(open) => {
          if (open) onEdit?.(record.id);
        }}
        trigger={
          <RowActionButton
            icon={PencilIcon}
            label="Editar"
            accessibleName={`Editar ${shiftName}`}
          />
        }
      >
        <UpsertOvertimeForm overtimeRecord={record} />
      </BaseDialog>
      <ConfirmActionForm
        onConfirm={() => onRemove(record.id)}
        title="Remover hora extra"
        description="Tem certeza que deseja remover este registro de hora extra?"
        trigger={
          <RowActionButton
            icon={Trash2}
            label="Remover"
            accessibleName={`Remover ${shiftName}`}
            destructive
          />
        }
      />
    </div>
  );
};
