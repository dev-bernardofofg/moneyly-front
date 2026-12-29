import { BaseButton } from '@/components/clickable/base-button';
import { Header } from '@/components/layout/header';
import { BaseDialog } from '@/components/portals/base-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import type { IOvertimeHeaderProps } from '@/types/routes-overtime.type';
import { Building2, Download, FileText, Plus, Sheet } from 'lucide-react';
import { CompaniesManager } from './companies-manager';
import { OvertimeExportActions } from './overtime-export-actions';
import { MONTH_TITLE_PATTERN } from './overtime.constant';
import { formatMonth } from './overtime.helpers';

export const OvertimeHeader = ({
  monthYear,
  isExportingPdf,
  onPdf,
  onCsv,
  onCompanyRemoved,
}: IOvertimeHeaderProps) => (
  <Header
    title="Horas extras"
    actions={[
      <DropdownMenu key="export">
        <DropdownMenuTrigger asChild>
          <BaseButton variant="outline" isLoading={isExportingPdf} loadingText="Gerando PDF">
            <Download className="mr-1 size-4" />
            Exportar
          </BaseButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onPdf}>
            <FileText className="size-4" />
            PDF (relatório)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onCsv}>
            <Sheet className="size-4" />
            CSV (planilha)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
      <BaseDialog
        key="manage-companies"
        title="Gerenciar empresas"
        description="Cadastre e gerencie as empresas para registro de horas extras"
        trigger={
          <BaseButton variant="outline">
            <Building2 className="mr-1 size-4" />
            Empresas
          </BaseButton>
        }
      >
        <CompaniesManager onRemoved={onCompanyRemoved} />
      </BaseDialog>,
      <BaseDialog
        key="new-overtime"
        title="Nova hora extra"
        description="Registre uma nova hora extra"
        trigger={<BaseButton clickAction="create">Nova hora extra</BaseButton>}
      >
        <UpsertOvertimeForm />
      </BaseDialog>,
    ]}
    fabActions={[
      {
        icon: Download,
        label: 'Exportar',
        dialogTitle: 'Exportar',
        dialogDescription: `Horas extras de ${formatMonth(monthYear, MONTH_TITLE_PATTERN)}`,
        children: (
          <OvertimeExportActions isExportingPdf={isExportingPdf} onPdf={onPdf} onCsv={onCsv} />
        ),
      },
      {
        icon: Building2,
        label: 'Empresas',
        dialogTitle: 'Gerenciar empresas',
        dialogDescription: 'Cadastre e gerencie as empresas para registro de horas extras',
        children: <CompaniesManager onRemoved={onCompanyRemoved} />,
      },
      {
        icon: Plus,
        label: 'Nova hora extra',
        dialogTitle: 'Nova hora extra',
        dialogDescription: 'Registre uma nova hora extra',
        children: <UpsertOvertimeForm />,
      },
    ]}
  />
);
