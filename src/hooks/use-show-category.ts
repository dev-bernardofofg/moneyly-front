import type { Category } from '@/api/generated';
import { usePutCategoriesShowId } from '@/api/generated/hooks/categories/categories';
import { categoryDataQueryKeys } from '@/api/category-data-query-keys';
import { getErrorMessage } from '@/lib/errors';
import { toastError } from '@/lib/toast';
import type { CustomAxiosError } from '@/types/error.type';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useShowCategory = (onShown?: () => void) => {
  const queryClient = useQueryClient();

  const { mutate, isPending, variables } = usePutCategoriesShowId({
    mutation: {
      // Nome vem da resposta: callback do mutate() se perde em cliques seguidos.
      onSuccess: ({ data }) => {
        toast.success(`${data.name} voltou para a lista`);
        categoryDataQueryKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
        onShown?.();
      },
      onError: (error: CustomAxiosError) => toastError(getErrorMessage(error)),
    },
  });

  const show = (category: Pick<Category, 'id' | 'name'>) => mutate({ id: category.id });

  let showingId: string | undefined;
  if (isPending) showingId = variables?.id;

  return { show, isShowing: isPending, showingId };
};
