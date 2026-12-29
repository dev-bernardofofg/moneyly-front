'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseStats } from '@/components/stats/base-stats';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { formatHoursLong } from './overtime-report.helpers';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { useGetCompanies } from '@/api/generated/hooks/companies/companies';
import { Company } from '@/api/generated';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Briefcase, Building2, Clock, Download, FileText, Plus, Sheet } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/auth-provider';
import { exportOvertimeCsv } from './overtime-export';
import { exportOvertimePdf } from './overtime-report.export';
import { useState } from 'react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toast';
import { BlockError } from '@/components/states/block-error';
import { OvertimeTable } from './overtime.table';
import { OvertimeMonthNavigator } from './overtime-month-navigator';
import { useOvertimeAction } from './overtime.action';
import { ALL_COMPANIES } from './overtime-filter.constant';
import { CompaniesManager } from './companies-manager';

const OvertimePage = () => {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const { user } = useAuth();
  const { data: companiesData } = useGetCompanies();
  let companies: Company[] = [];
  if (companiesData?.data != null) companies = companiesData.data;

  const {
    records,
    summary,
    isLoading,
    hasError,
    retry,
    pagination,
    paginationParams,
    setPaginationParams,
    monthYear,
    setMonthYear,
    companyFilter,
    companyId,
    setCompanyFilter,
  } = useOvertimeAction();

  const handleExportCsv = async () => {
    try {
      await exportOvertimeCsv({ month: monthYear.month, year: monthYear.year, companyId });
      toast.success('CSV exportado com sucesso');
    } catch {
      toastError('Falha ao exportar CSV');
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportOvertimePdf({
        month: monthYear.month,
        year: monthYear.year,
        companyId,
        companyName: companies.find((company) => company.id === companyFilter)?.name,
        ownerName: user?.name,
      });
      toast.success('PDF exportado com sucesso');
    } catch {
      toastError('Falha ao exportar PDF');
    } finally {
      setIsExportingPdf(false);
    }
  };

  let byCompany: OvertimeSummary['byCompany'] = [];
  if (summary?.byCompany != null) byCompany = summary.byCompany;
  // O resumo é do mês inteiro; com filtro de empresa, o total da tabela é o dessa empresa.
  const filteredCompany = byCompany.find((company) => company.companyId === companyFilter);
  let filteredHours = 0;
  if (filteredCompany?.hours != null) filteredHours = filteredCompany.hours;
  let filteredAmount = 0;
  if (filteredCompany?.amount != null) filteredAmount = filteredCompany.amount;
  const tableTotals =
    companyFilter === ALL_COMPANIES
      ? summary && { hours: summary.totalHours, amount: summary.totalAmount }
      : { hours: filteredHours, amount: filteredAmount };
  let totalAmount = 0;
  if (summary?.totalAmount != null) totalAmount = summary.totalAmount;
  let total = 0;
  if (pagination?.total != null) total = pagination.total;
  let totalPages = 0;
  if (pagination?.totalPages != null) totalPages = pagination.totalPages;
  let shiftsLabel = '';
  // O resumo é do mês inteiro; com filtro de empresa a contagem da tabela não bate com ele.
  if (companyFilter === ALL_COMPANIES && pagination?.total != null) {
    shiftsLabel = `em ${pagination.total} ${pagination.total === 1 ? 'plantão' : 'plantões'}`;
  }

  return (
    <Fade>
      <Header
        title="Horas extras"
        actions={[
          <DropdownMenu key="export">
            <DropdownMenuTrigger asChild>
              <BaseButton variant="outline" isLoading={isExportingPdf} loadingText="Gerando PDF">
                <Download className="size-4 mr-1" />
                Exportar
              </BaseButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={handleExportPdf}>
                <FileText className="size-4" />
                PDF (relatório)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleExportCsv}>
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
                <Building2 className="size-4 mr-1" />
                Empresas
              </BaseButton>
            }
          >
            <CompaniesManager />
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
            label: 'Exportar CSV',
            dialogTitle: 'Exportar CSV',
            dialogDescription: 'Exportar horas extras do mês selecionado',
            children: (
              <div className="flex flex-col gap-3 pt-2">
                <p className="text-sm text-muted-foreground">
                  Exporta os registros do mês selecionado em formato CSV.
                </p>
                <BaseButton onClick={handleExportCsv}>
                  <Download className="size-4" />
                  Exportar
                </BaseButton>
              </div>
            ),
          },
          {
            icon: Building2,
            label: 'Empresas',
            dialogTitle: 'Gerenciar empresas',
            dialogDescription: 'Cadastre e gerencie as empresas para registro de horas extras',
            children: <CompaniesManager />,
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
      <StaggeredFade variant="page" className="grid grid-rows-[auto_auto_1fr]">
        <OvertimeMonthNavigator monthYear={monthYear} onChange={setMonthYear} />

        <StaggeredFade className="grid grid-cols-2 gap-2">
          <BaseStats
            name="Total de horas"
            value={summary ? formatHoursLong(summary.totalHours) : '0h'}
            Icon={Clock}
            variant="neutral"
            description={shiftsLabel}
            loading={isLoading}
            unavailable={hasError}
          />
          <BaseStats
            name="Valor total"
            value={totalAmount}
            Icon={Briefcase}
            isMonetary
            loading={isLoading}
            unavailable={hasError}
          />
        </StaggeredFade>

        {byCompany.length > 1 && (
          <div className="flex flex-col gap-2 rounded-2xl border glass p-4">
            <span className="text-[13px] font-medium text-muted-foreground">Por empresa</span>
            {byCompany.map((item) => (
              <div key={item.companyId} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{item.companyName}</span>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">{formatHoursLong(item.hours)}</span>
                  <span className="font-medium">
                    {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2 size-full">
          {companies.length > 1 && (
            <div className="flex items-center gap-2 px-0.5">
              <span className="text-sm text-muted-foreground shrink-0">Empresa</span>
              <Select value={companyFilter} onValueChange={setCompanyFilter}>
                <SelectTrigger className="h-8 w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_COMPANIES}>Todas</SelectItem>
                  {companies.map((c: Company) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {hasError ? (
            <BlockError message="Não foi possível carregar as horas extras." onRetry={retry} />
          ) : (
            <OvertimeTable
              records={records}
              isLoading={isLoading}
              totals={tableTotals}
              tableOptions={{
                pagination: {
                  ...paginationParams,
                  total,
                  totalPages,
                },
              }}
              onPaginationChange={setPaginationParams}
            />
          )}
        </div>
      </StaggeredFade>
    </Fade>
  );
};

export default OvertimePage;
