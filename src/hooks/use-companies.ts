import { useGetCompanies } from '@/api/generated/hooks/companies/companies';
import type { IUseCompaniesReturn } from '@/types/hooks.type';

export const useCompanies = (): IUseCompaniesReturn => {
  const { data, isPending, isLoading, isLoadingError, errorUpdateCount, fetchStatus, refetch } =
    useGetCompanies();

  let companies: IUseCompaniesReturn['companies'] = null;
  if (data?.data != null) companies = data.data;

  // Sem rede na primeira carga a consulta pausa: não é carregando nem erro para o TanStack.
  const unanswered = fetchStatus === 'paused' && isPending;

  // Ao tentar de novo sem dado, a consulta volta a "pending" e o aviso sumiria com o foco dentro.
  const failedBefore = data === undefined && errorUpdateCount > 0;

  return {
    companies,
    isLoading,
    hasError: isLoadingError || unanswered || failedBefore,
    isRetrying: failedBefore && fetchStatus === 'fetching',
    retry: () => {
      refetch();
    },
  };
};
