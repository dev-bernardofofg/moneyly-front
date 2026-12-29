'use client';

import {
  getGetCompaniesQueryKey,
  useDeleteCompaniesId,
} from '@/api/generated/hooks/companies/companies';
import { getGetOvertimeQueryKey } from '@/api/generated/hooks/overtime/overtime';
import type { Company } from '@/api/generated';
import { BaseButton } from '@/components/clickable/base-button';
import { BaseDialog } from '@/components/portals/base-dialog';
import { BlockError } from '@/components/states/block-error';
import { Skeleton } from '@/components/ui/skeleton';
import { queryClient } from '@/contexts';
import { ConfirmActionForm } from '@/forms/confirm-action';
import { UpsertCompanyForm } from '@/forms/upsert-company.form';
import { useCompanies } from '@/hooks/use-companies';
import { getErrorMessage } from '@/lib/errors';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import type { ICompaniesManagerProps } from '@/types/routes-overtime.type';
import { Building2, PencilIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export const CompaniesManager = ({ onRemoved }: ICompaniesManagerProps) => {
  const { companies, isLoading, hasError, isRetrying, retry } = useCompanies();

  const { mutate: remove } = useDeleteCompaniesId({
    mutation: {
      onSuccess: (_, { id }) => {
        onRemoved?.(id);
        toast.success('Empresa removida');
        queryClient.invalidateQueries({ queryKey: getGetCompaniesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOvertimeQueryKey() });
      },
      onError: (error: CustomAxiosError) => {
        toastError(getErrorMessage(error));
      },
    },
  });

  if (hasError) {
    return (
      <BlockError
        message="Não foi possível carregar as empresas."
        onRetry={retry}
        isRetrying={isRetrying}
      />
    );
  }

  if (isLoading || companies === null) {
    return (
      <div className="flex flex-col gap-2" aria-label="Carregando empresas" role="status">
        <Skeleton className="h-14 w-full motion-reduce:animate-none" />
        <Skeleton className="h-14 w-full motion-reduce:animate-none" />
      </div>
    );
  }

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

      {companies.length === 0 ? (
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
                    <BaseButton
                      variant="rowAction"
                      size="icon"
                      aria-label={`Editar ${company.name}`}
                    >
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
                    <BaseButton
                      variant="rowActionDestructive"
                      size="icon"
                      aria-label={`Remover ${company.name}`}
                    >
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
