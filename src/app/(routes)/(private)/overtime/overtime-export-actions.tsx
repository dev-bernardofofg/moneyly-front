import { BaseButton } from '@/components/clickable/base-button';
import type { IOvertimeExportActionsProps } from '@/types/routes-overtime.type';
import { FileText, Sheet } from 'lucide-react';

export const OvertimeExportActions = ({
  isExportingPdf,
  onPdf,
  onCsv,
}: IOvertimeExportActionsProps) => (
  <div className="flex flex-col gap-2 pt-2">
    <BaseButton
      className="h-11"
      onClick={onPdf}
      isLoading={isExportingPdf}
      loadingText="Gerando PDF"
    >
      <FileText className="size-4" />
      PDF (relatório)
    </BaseButton>
    <BaseButton variant="outline" className="h-11" onClick={onCsv}>
      <Sheet className="size-4" />
      CSV (planilha)
    </BaseButton>
  </div>
);
