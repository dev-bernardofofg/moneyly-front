import { useGetCompanies } from '@/api/generated/hooks/companies/companies';
import type { IUseCompaniesReturn } from '@/types/hooks.type';

export const useCompanies = (): IUseCompaniesReturn => {
  const { data, isPending, isLoading, isLoadingError, fetchStatus, refetch } = useGetCompanies();

  let companies: IUseCompaniesReturn['companies'] = null;
  if (data?.data != null) companies = data.data;

  // Sem rede na primeira carga a consulta pausa: não é carregando nem erro para o TanStack.
  const unanswered = fetchStatus === 'paused' && isPending;

  return {
    companies,
    isLoading,
    hasError: isLoadingError || unanswered,
    retry: () => {
      refetch();
    },
  };
};
