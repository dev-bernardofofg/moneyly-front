import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { EmptyState } from '@/components/states/empty-state';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import type { IOvertimeEmptyMonthProps } from '@/types/routes-overtime.type';
import { Clock } from 'lucide-react';
import { MONTH_NAME_PATTERN } from './overtime.constant';
import { formatMonth } from './overtime.helpers';

export const OvertimeEmptyMonth = ({ monthYear }: IOvertimeEmptyMonthProps) => (
  <EmptyState
    Icon={Clock}
    title={`Nenhuma hora extra em ${formatMonth(monthYear, MONTH_NAME_PATTERN)}`}
    className="max-md:glass max-md:m-0 md:m-4"
  >
    <BaseDialog
      title="Nova hora extra"
      description="Registre uma nova hora extra"
      trigger={<BaseButton clickAction="create">Registrar hora extra</BaseButton>}
    >
      <UpsertOvertimeForm />
    </BaseDialog>
  </EmptyState>
);
