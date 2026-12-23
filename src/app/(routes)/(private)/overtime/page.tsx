'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';

const fmtHours = (n: number) => {
  const h = Math.floor(n);
  const min = Math.round((n - h) * 60);
  return min > 0 ? `${h}h ${min}min` : `${h}h`;
};

import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BaseStats } from '@/components/stats/base-stats';
import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { StaggeredFade } from '@/components/motions/staggered-fade';
import { UpsertCompanyForm } from '@/forms/upsert-company.form';
import { UpsertOvertimeForm } from '@/forms/upsert-overtime.form';
import { useGetCompanies } from '@/api/generated/hooks/companies/companies';
import { getOvertimeExport } from '@/api/generated/hooks/overtime/overtime';
import { queryClient } from '@/contexts';
import { getErrorMessage } from '@/lib/errors';
import { CustomAxiosError } from '@/types/error.type';
import {
  getGetCompaniesQueryKey,
  useDeleteCompaniesId,
} from '@/api/generated/hooks/companies/companies';
import { Company } from '@/api/generated';
import type { OvertimeSummary } from '@/api/generated/types/OvertimeSummary';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Briefcase,
  Building2,
  Clock,
  Download,
  FileText,
  PencilIcon,
  Plus,
  Sheet,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/auth-provider';
import { exportOvertimePdf } from './overtime-report.export';
import { reportFileName } from './overtime-report.helpers';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { BlockError } from '@/components/states/block-error';
import { OvertimeTable } from './overtime.table';
import { OvertimeMonthNavigator } from './overtime-month-navigator';
import { useOvertimeAction } from './overtime.action';
import { ALL_COMPANIES } from './overtime-filter.constant';

const CompaniesManager = () => {
  const { data: companiesData, isLoading } = useGetCompanies();
  let companies: Company[] = [];
  if (companiesData?.data != null) companies = companiesData.data;

  const { mutate: remove } = useDeleteCompaniesId({
    mutation: {
      onSuccess: () => {
        toast.success('Empresa removida');
        queryClient.invalidateQueries({ queryKey: getGetCompaniesQueryKey() });
      },
      onError: (error: CustomAxiosError) => {
        toast.error(getErrorMessage(error));
      },
    },
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {companies.length} empresa{companies.length !== 1 ? 's' : ''} cadastrada
          {companies.length !== 1 ? 's' : ''}
        </span>
        <BaseDialog
          title="Nova empresa"
          description="Cadastre uma nova empresa para registrar horas extras"
          trigger={
            <BaseButton clickAction="create" className="text-xs h-8 px-3">
              Nova empresa
            </BaseButton>
          }
        >
          <UpsertCompanyForm />
        </BaseDialog>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground text-center py-4">Carregando...</div>
      ) : companies.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground">
          <Building2 className="size-10 opacity-40" />
          <span className="text-sm">Nenhuma empresa cadastrada</span>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {companies.map((company: Company) => (
            <div
              key={company.id}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2"
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">{company.name}</span>
                <span className="text-xs text-muted-foreground">
                  {FN_UTILS_NUMBERS.formatCurrency(company.hourlyRate)}/h
                </span>
              </div>
              <div className="flex items-center gap-2">
                <BaseDialog
                  title="Editar empresa"
                  description="Editar dados da empresa"
                  trigger={
                    <BaseButton variant="rowAction" size="icon" aria-label="Editar">
                      <PencilIcon className="size-4" />
                    </BaseButton>
                  }
                >
                  <UpsertCompanyForm company={company} />
                </BaseDialog>
                <ConfirmActionForm
                  onConfirm={() => remove({ id: company.id })}
                  title="Remover empresa"
                  description={`Remover a empresa "${company.name}"? Registros existentes serão mantidos.`}
                  trigger={
                    <BaseButton variant="rowActionDestructive" size="icon" aria-label="Remover">
                      <Trash2 className="size-4" />
                    </BaseButton>
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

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
      const csv = await getOvertimeExport({
        month: monthYear.month,
        year: monthYear.year,
        companyId,
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportFileName(monthYear.month, monthYear.year)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exportado com sucesso');
    } catch {
      toast.error('Falha ao exportar CSV');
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
      toast.error('Falha ao exportar PDF');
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
            value={summary ? fmtHours(summary.totalHours) : '0h'}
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
          <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
            <span className="text-[13px] font-medium text-muted-foreground">Por empresa</span>
            {byCompany.map((item) => (
              <div key={item.companyId} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{item.companyName}</span>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">{fmtHours(item.hours)}</span>
                  <span className="font-medium">
                    {FN_UTILS_NUMBERS.formatCurrency(item.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2 overflow-y-hidden size-full">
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
